create or replace view marketplace_private.catalog_products as
select p.id, p.name, p.slug, p.brand, p.description, p.condition, p.published_at,
       s.id as store_id, s.name as store_name, s.temporarily_closed,
       p.delivery_enabled and s.delivery_enabled as delivery,
       p.pickup_enabled and s.pickup_enabled and nullif(btrim(shop.address),'') is not null and nullif(btrim(shop.address_number),'') is not null and nullif(btrim(shop.neighborhood),'') is not null as pickup,
       c.slug as category, c.name as category_name,
       case when p.pickup_enabled and s.pickup_enabled and nullif(btrim(shop.address),'') is not null and nullif(btrim(shop.address_number),'') is not null and nullif(btrim(shop.neighborhood),'') is not null then
         concat_ws(', ', btrim(shop.address), btrim(shop.address_number),
           nullif(btrim(shop.complement), ''), btrim(shop.neighborhood), 'Barra da Estiva - BA')
       end as pickup_address
from public.products p
join marketplace_private.catalog_stores s on s.id = p.store_id
join public.stores shop on shop.id = p.store_id
join public.categories c on c.id = p.category_id and c.active
left join public.subcategories sc on sc.id = p.subcategory_id and sc.active
where p.status = 'active' and p.moderation_status = 'approved'
  and p.published_at <= now() and (p.subcategory_id is null or sc.id is not null);

create or replace function marketplace_private.checkout_quote(p_items jsonb, p_method text, p_address uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  item_count integer;
  valid_count integer;
  fees public.marketplace_fees;
  lines jsonb;
  subtotal numeric;
  buyer_fee numeric;
  delivery_fee numeric;
begin
  if auth.uid() is null or not marketplace_private.is_active_account() then
    raise exception 'Entre em uma conta ativa para continuar.' using errcode = '42501';
  end if;
  if p_method is null or p_method not in ('delivery','pickup') then
    raise exception 'Escolha entrega ou retirada.';
  end if;
  if p_method = 'delivery' and not exists (
    select 1 from public.buyer_addresses where buyer_id = auth.uid() and id = p_address
  ) then
    raise exception 'Selecione um endereço da sua conta.';
  end if;
  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'O carrinho está vazio ou inválido.';
  end if;
  item_count := jsonb_array_length(p_items);
  if item_count not between 1 and 30 then
    raise exception 'O carrinho deve ter entre 1 e 30 variações.';
  end if;

  with requested as (
    select variant_id, quantity
    from jsonb_to_recordset(p_items) as item(variant_id uuid, quantity integer)
  ),
  valid as (
    select v.id, p.name product_name, v.name variant_name, p.store_name, case when p_method = 'pickup' then p.pickup_address end as pickup_address,
      r.quantity, coalesce(v.promotional_price, v.price) unit_price
    from requested r join public.product_variants v on v.id = r.variant_id
    join marketplace_private.catalog_products p on p.id = v.product_id
    where r.quantity between 1 and 99 and v.active and not p.temporarily_closed
      and v.stock_quantity - v.reserved_quantity >= r.quantity
      and case p_method when 'delivery' then p.delivery else p.pickup end
  )
  select count(distinct valid.id), jsonb_agg(to_jsonb(valid) order by valid.store_name, valid.id),
    sum(round(valid.unit_price * valid.quantity, 2))
  into valid_count, lines, subtotal from valid;

  if valid_count <> item_count then
    raise exception 'Há itens sem estoque suficiente ou indisponíveis para a modalidade escolhida. Confira o carrinho.';
  end if;
  select * into strict fees from public.marketplace_fees;
  buyer_fee := round(subtotal * fees.buyer_fee_bps / 10000, 2);
  delivery_fee := case when p_method = 'delivery' then fees.delivery_fee_cents / 100.0 else 0 end;
  return jsonb_build_object('items', lines, 'subtotal', subtotal, 'buyer_fee', buyer_fee,
    'delivery_fee', delivery_fee, 'total', subtotal + buyer_fee + delivery_fee);
end;
$$;

