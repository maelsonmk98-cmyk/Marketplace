create table public.marketplace_fees (
  id uuid primary key default '00000000-0000-0000-0000-000000000001'
    check (id = '00000000-0000-0000-0000-000000000001'),
  buyer_fee_bps integer not null default 0 check (buyer_fee_bps between 0 and 10000),
  delivery_fee_cents integer not null default 0 check (delivery_fee_cents between 0 and 100000),
  updated_at timestamptz not null default now()
);
insert into public.marketplace_fees default values;
alter table public.marketplace_fees enable row level security;
revoke all on public.marketplace_fees from public, anon, authenticated;
grant select on public.marketplace_fees to authenticated;
grant update(buyer_fee_bps, delivery_fee_cents) on public.marketplace_fees to authenticated;
create policy admin_read_marketplace_fees on public.marketplace_fees for select to authenticated
  using ((select marketplace_private.is_admin()));
create policy admin_update_marketplace_fees on public.marketplace_fees for update to authenticated
  using ((select marketplace_private.is_admin())) with check ((select marketplace_private.is_admin()));

create function marketplace_private.record_marketplace_fees() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if (old.buyer_fee_bps, old.delivery_fee_cents)
    is distinct from (new.buyer_fee_bps, new.delivery_fee_cents) then
    new.updated_at := now();
    insert into marketplace_private.admin_audit_log
      (actor_id, action, resource_table, resource_id, before_state, after_state)
    values (auth.uid(), 'marketplace_fees_updated', 'marketplace_fees', new.id,
      jsonb_build_object('buyer_fee_bps', old.buyer_fee_bps, 'delivery_fee_cents', old.delivery_fee_cents),
      jsonb_build_object('buyer_fee_bps', new.buyer_fee_bps, 'delivery_fee_cents', new.delivery_fee_cents));
  end if;
  return new;
end;
$$;
revoke execute on function marketplace_private.record_marketplace_fees() from public, anon, authenticated;
create trigger record_marketplace_fees before update on public.marketplace_fees
  for each row execute function marketplace_private.record_marketplace_fees();

create function marketplace_private.checkout_quote(p_items jsonb, p_method text, p_address uuid)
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
    select v.id, p.name product_name, v.name variant_name, p.store_name,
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

create function public.checkout_quote(p_items jsonb, p_method text, p_address uuid default null)
returns jsonb language sql stable set search_path = '' as $$
  select marketplace_private.checkout_quote(p_items, p_method, p_address);
$$;
revoke execute on function marketplace_private.checkout_quote(jsonb,text,uuid),
  public.checkout_quote(jsonb,text,uuid) from public, anon, authenticated;
grant execute on function marketplace_private.checkout_quote(jsonb,text,uuid),
  public.checkout_quote(jsonb,text,uuid) to authenticated;
