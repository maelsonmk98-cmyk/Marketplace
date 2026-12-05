-- Existing product tables and seller policies remain the source of truth.
create view marketplace_private.catalog_stores as
select s.id, s.name, s.slug, s.description, s.temporarily_closed,
       s.delivery_enabled, s.pickup_enabled
from public.stores s
join public.profiles owner on owner.id = s.seller_id
join public.seller_applications a on a.id = s.application_id and a.user_id = owner.id
join public.cities city on city.id = s.city_id
where s.status = 'active' and owner.active and owner.role = 'seller'
  and a.status = 'approved' and city.active and city.slug = 'barra-da-estiva';

create view marketplace_private.catalog_products as
select p.id, p.name, p.slug, p.brand, p.description, p.condition, p.published_at,
       s.id as store_id, s.name as store_name, s.temporarily_closed,
       p.delivery_enabled and s.delivery_enabled as delivery,
       p.pickup_enabled and s.pickup_enabled as pickup,
       c.slug as category, c.name as category_name
from public.products p
join marketplace_private.catalog_stores s on s.id = p.store_id
join public.categories c on c.id = p.category_id and c.active
left join public.subcategories sc on sc.id = p.subcategory_id and sc.active
where p.status = 'active' and p.moderation_status = 'approved'
  and p.published_at <= now() and (p.subcategory_id is null or sc.id is not null);

create function marketplace_private.catalog_search(
  p_query text, p_category text, p_min numeric, p_max numeric,
  p_available boolean, p_sort text, p_page integer, p_offers boolean
) returns jsonb
language sql stable security definer set search_path = '' as $$
  with matches as (
    select p.id, p.name, p.brand, p.store_name, p.published_at, selected.price,
           selected.original_price, selected.available, image.storage_path
    from marketplace_private.catalog_products p
    cross join lateral (
      select coalesce(v.promotional_price, v.price) price, v.price original_price,
             not p.temporarily_closed and (p.delivery or p.pickup)
               and v.stock_quantity > v.reserved_quantity available
      from public.product_variants v
      where v.product_id = p.id and v.active
        and (not coalesce(p_offers, false) or v.promotional_price is not null)
        and (p_min is null or coalesce(v.promotional_price, v.price) >= p_min)
        and (p_max is null or coalesce(v.promotional_price, v.price) <= p_max)
        and (not coalesce(p_available, false) or (
          not p.temporarily_closed and (p.delivery or p.pickup)
          and v.stock_quantity > v.reserved_quantity))
      order by available desc, price, v.id
      limit 1
    ) selected
    left join lateral (
      select i.storage_path from public.product_images i
      where i.product_id = p.id and i.variant_id is null
      order by i.is_primary desc, i.sort_order, i.id limit 1
    ) image on true
    where (nullif(p_category, '') is null or p.category = p_category)
      and (nullif(btrim(p_query), '') is null or
           strpos(lower(concat_ws(' ', p.name, p.brand, p.store_name)),
                  lower(left(btrim(p_query), 100))) > 0)
    order by case when p_sort = 'menor-preco' then selected.price end,
             case when p_sort = 'maior-preco' then selected.price end desc,
             p.published_at desc, p.id
    offset greatest(0, least(coalesce(p_page, 1), 1000) - 1) * 24 limit 25
  )
  select coalesce(jsonb_agg(to_jsonb(m) order by
    case when p_sort = 'menor-preco' then m.price end,
    case when p_sort = 'maior-preco' then m.price end desc,
    m.published_at desc, m.id), '[]'::jsonb)
  from matches m;
$$;

create function marketplace_private.catalog_product(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(p) || jsonb_build_object(
    'variants', (select coalesce(jsonb_agg(jsonb_build_object(
      'id', v.id, 'name', v.name, 'attributes', v.attributes,
      'price', v.price, 'promotional_price', v.promotional_price,
      'available', not p.temporarily_closed and (p.delivery or p.pickup)
        and v.stock_quantity > v.reserved_quantity
    ) order by v.sort_order, v.id), '[]'::jsonb)
      from public.product_variants v where v.product_id = p.id and v.active),
    'images', (select coalesce(jsonb_agg(jsonb_build_object(
      'path', i.storage_path, 'alt', i.alt_text, 'variant_id', i.variant_id
    ) order by i.is_primary desc, i.sort_order, i.id), '[]'::jsonb)
      from public.product_images i where i.product_id = p.id
        and (i.variant_id is null or exists (
          select 1 from public.product_variants v where v.id = i.variant_id and v.active
        )))
  ) from marketplace_private.catalog_products p where p.id = p_id;
$$;

create function marketplace_private.catalog_store_list() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(s) order by s.name, s.id), '[]'::jsonb)
  from (select * from marketplace_private.catalog_stores order by name, id limit 24) s;
$$;

create function public.catalog_search(
  p_query text default null, p_category text default null,
  p_min numeric default null, p_max numeric default null, p_available boolean default false,
  p_sort text default null, p_page integer default 1, p_offers boolean default false
) returns jsonb language sql stable set search_path = '' as $$
  select marketplace_private.catalog_search(p_query, p_category, p_min, p_max,
    p_available, p_sort, p_page, p_offers);
$$;
create function public.catalog_product(p_id uuid) returns jsonb
language sql stable set search_path = '' as $$
  select marketplace_private.catalog_product(p_id);
$$;
create function public.catalog_store_list() returns jsonb
language sql stable set search_path = '' as $$
  select marketplace_private.catalog_store_list();
$$;

create function marketplace_private.change_product_workflow(
  p_product uuid, p_action text, p_reason text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  item public.products;
  admin_review boolean := coalesce(p_action in ('approve', 'reject', 'suspend'), false);
begin
  if auth.uid() is null or (
    admin_review and not marketplace_private.is_admin()
  ) or (
    not admin_review and not marketplace_private.can_manage_product(p_product)
  ) then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;

  select * into strict item from public.products where id = p_product for update;
  if p_action in ('submit', 'approve') and (
    not exists (select 1 from public.product_variants where product_id = p_product and active)
    or not exists (select 1 from public.product_images where product_id = p_product and variant_id is null)
  ) then
    raise exception 'Adicione uma foto e pelo menos uma variação ativa.';
  end if;

  case p_action
    when 'submit' then
      if item.moderation_status = 'suspended' then raise exception 'Produto suspenso.'; end if;
      update public.products set status = 'active', moderation_status = 'pending',
        published_at = null, moderation_reason = null where id = p_product;
    when 'pause' then
      update public.products set status = 'inactive', published_at = null where id = p_product;
    when 'approve' then
      if item.status <> 'active' or item.moderation_status <> 'pending' then
        raise exception 'O produto precisa estar aguardando revisão.';
      end if;
      update public.products set moderation_status = 'approved', moderation_reason = null,
        published_at = now() where id = p_product;
    when 'reject', 'suspend' then
      if nullif(btrim(p_reason), '') is null or length(btrim(p_reason)) > 500 then
        raise exception 'Informe um motivo de até 500 caracteres.';
      end if;
      update public.products set moderation_status = case when p_action = 'reject'
        then 'rejected' else 'suspended' end, moderation_reason = btrim(p_reason),
        published_at = null where id = p_product;
    else
      raise exception 'Ação inválida.';
  end case;

  if admin_review then
    insert into marketplace_private.admin_audit_log
      (actor_id, action, resource_table, resource_id, before_state, after_state)
    select auth.uid(), 'product_' || p_action, 'products', id,
      jsonb_build_object('moderation_status', item.moderation_status),
      jsonb_build_object('moderation_status', moderation_status)
    from public.products where id = p_product;
  end if;
end;
$$;

create function marketplace_private.adjust_product_stock(
  p_variant uuid, p_expected integer, p_stock integer, p_reason text
) returns void language plpgsql security definer set search_path = '' as $$
declare
  variant public.product_variants;
  delta integer;
begin
  if auth.uid() is null or not marketplace_private.can_manage_product_variant(p_variant) then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  select * into strict variant from public.product_variants where id = p_variant for update;
  if p_expected is distinct from variant.stock_quantity then
    raise exception 'Estoque alterado em outra sessão. Atualize a página e tente de novo.';
  end if;
  if p_stock is null or p_stock < variant.reserved_quantity then
    raise exception 'O novo estoque não pode ser menor que a quantidade reservada.';
  end if;
  if nullif(btrim(p_reason), '') is null or length(btrim(p_reason)) > 500 then
    raise exception 'Informe um motivo de até 500 caracteres.';
  end if;
  delta := p_stock - variant.stock_quantity;
  if delta = 0 then return; end if;
  update public.product_variants set stock_quantity = p_stock, updated_at = now() where id = p_variant;
  insert into public.inventory_movements
    (variant_id, movement_type, quantity, stock_before, stock_after, reason, performed_by)
  values (p_variant, case when delta > 0 then 'adjustment_in' else 'adjustment_out' end,
    delta, variant.stock_quantity, p_stock, btrim(p_reason), auth.uid());
end;
$$;

create function public.change_product_workflow(p_product uuid, p_action text, p_reason text default null)
returns void language sql set search_path = '' as $$
  select marketplace_private.change_product_workflow(p_product, p_action, p_reason);
$$;
create function public.adjust_product_stock(p_variant uuid, p_expected integer, p_stock integer, p_reason text)
returns void language sql set search_path = '' as $$
  select marketplace_private.adjust_product_stock(p_variant, p_expected, p_stock, p_reason);
$$;

-- Allow only approved photos to be signed by visitors. Draft files remain private.
insert into storage.buckets(id, name, public, file_size_limit, allowed_mime_types)
values ('product-photos', 'product-photos', false, 5242880, array['image/jpeg','image/png','image/webp']);

create function marketplace_private.can_read_catalog_photo(p_path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.product_images i
    join marketplace_private.catalog_products p on p.id = i.product_id
    where i.storage_path = p_path
      and (i.variant_id is null or exists (
        select 1 from public.product_variants v where v.id = i.variant_id and v.active
      ))
  );
$$;
create function marketplace_private.can_manage_catalog_photo(p_path text) returns boolean
language sql stable set search_path = '' as $$
  select case when split_part(p_path, '/', 1) ~ '^[0-9a-f-]{36}$'
    and pg_input_is_valid(split_part(p_path, '/', 1), 'uuid')
    then marketplace_private.can_manage_product(split_part(p_path, '/', 1)::uuid)
    else false end;
$$;

create policy product_photos_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-photos' and marketplace_private.can_read_catalog_photo(name));
create policy product_photos_staff_read on storage.objects for select to authenticated
  using (bucket_id = 'product-photos' and
    (marketplace_private.can_manage_catalog_photo(name) or marketplace_private.is_admin()));
create policy product_photos_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'product-photos' and marketplace_private.can_manage_catalog_photo(name));
create policy product_photos_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-photos' and marketplace_private.can_manage_catalog_photo(name)
    and not marketplace_private.can_read_catalog_photo(name));

grant usage on schema marketplace_private to anon, authenticated;
revoke all on marketplace_private.catalog_stores, marketplace_private.catalog_products from public, anon, authenticated;

revoke execute on function marketplace_private.catalog_search(text,text,numeric,numeric,boolean,text,integer,boolean),
  marketplace_private.catalog_product(uuid), marketplace_private.catalog_store_list(),
  marketplace_private.can_read_catalog_photo(text),
  public.catalog_search(text,text,numeric,numeric,boolean,text,integer,boolean),
  public.catalog_product(uuid), public.catalog_store_list() from public, anon, authenticated;
grant execute on function marketplace_private.catalog_search(text,text,numeric,numeric,boolean,text,integer,boolean),
  marketplace_private.catalog_product(uuid), marketplace_private.catalog_store_list(),
  marketplace_private.can_read_catalog_photo(text),
  public.catalog_search(text,text,numeric,numeric,boolean,text,integer,boolean),
  public.catalog_product(uuid), public.catalog_store_list() to anon, authenticated;

revoke execute on function marketplace_private.change_product_workflow(uuid,text,text),
  marketplace_private.adjust_product_stock(uuid,integer,integer,text),
  marketplace_private.can_manage_catalog_photo(text),
  public.change_product_workflow(uuid,text,text), public.adjust_product_stock(uuid,integer,integer,text)
  from public, anon, authenticated;
grant execute on function marketplace_private.change_product_workflow(uuid,text,text),
  marketplace_private.adjust_product_stock(uuid,integer,integer,text),
  marketplace_private.can_manage_catalog_photo(text),
  public.change_product_workflow(uuid,text,text), public.adjust_product_stock(uuid,integer,integer,text)
  to authenticated;

-- Keep reviewed descriptions and photos stable until the seller pauses the listing.
create function marketplace_private.guard_catalog_content() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  current_status text;
  review_status text;
begin
  if tg_table_name = 'products' then
    if old.status = 'active' and old.moderation_status = 'approved'
      and (old.name, old.description, old.brand, old.condition, old.category_id, old.subcategory_id, old.slug)
        is distinct from
        (new.name, new.description, new.brand, new.condition, new.category_id, new.subcategory_id, new.slug)
    then
      raise exception 'Pause o produto antes de alterar o conteúdo aprovado.';
    end if;
    return new;
  end if;

  select status, moderation_status into current_status, review_status
  from public.products where id = case when tg_op = 'INSERT' then new.product_id else old.product_id end
  for update;
  if current_status = 'active' and review_status = 'approved' then
    raise exception 'Pause o produto antes de alterar as fotos aprovadas.';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

revoke execute on function marketplace_private.guard_catalog_content() from public, anon, authenticated;
create trigger protect_reviewed_product_content before update on public.products
  for each row execute function marketplace_private.guard_catalog_content();
create trigger protect_reviewed_product_photos before insert or update or delete on public.product_images
  for each row execute function marketplace_private.guard_catalog_content();
