create table public.order_requests (
 id uuid primary key default gen_random_uuid(),
 buyer_id uuid not null references public.profiles,
 batch_id uuid not null,
 store_id uuid not null references public.stores,
 store_name text not null,
 method text not null check(method in ('pickup','delivery')),
 delivery_address jsonb,
 items jsonb not null,
 subtotal numeric not null,
 buyer_fee numeric not null,
 delivery_fee numeric not null,
 status text not null default 'pending' check(status in ('pending','accepted','declined','cancelled')),
 reason text,
 created_at timestamptz not null default now(),
 decided_at timestamptz,
 unique(buyer_id,batch_id,store_id)
);
create index requests_by_buyer on public.order_requests(buyer_id,created_at desc);
create index requests_by_store on public.order_requests(store_id,created_at desc);
alter table public.order_requests enable row level security;
revoke all on public.order_requests from public,anon,authenticated;
grant select on public.order_requests to authenticated;
create policy request_visibility on public.order_requests for select to authenticated using (
 (buyer_id=(select auth.uid()) and (select marketplace_private.is_active_account()))
 or marketplace_private.can_manage_store_products(store_id) or (select marketplace_private.is_admin())
);

create function marketplace_private.submit_requests(p_batch uuid,p_items jsonb,p_method text,p_address uuid,p_quote jsonb)
returns void language plpgsql security definer set search_path='' as $$
declare
 actor uuid := auth.uid();
 quote jsonb;
 addr jsonb;
 shop record;
 running numeric := 0;
 allocated numeric := 0;
 fee numeric;
begin
 if actor is null or not marketplace_private.is_active_account() or p_batch is null then raise exception 'Conta indisponível.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(actor::text,1));
 if exists(select from public.order_requests where buyer_id=actor and batch_id=p_batch) then return; end if;
 if (select count(distinct batch_id) from public.order_requests where buyer_id=actor and created_at>now()-interval '1 hour') >= 20 then raise exception 'Limite de solicitações por hora atingido.'; end if;
 quote := marketplace_private.checkout_quote(p_items,p_method,p_address);
 if quote is distinct from p_quote then raise exception 'A prévia mudou. Calcule o total novamente.'; end if;
 if p_method='delivery' then
   select to_jsonb(a)-'id'-'buyer_id'-'created_at' into strict addr from public.buyer_addresses a where a.id=p_address and a.buyer_id=actor;
 end if;
 for shop in
   select p.store_id, max(line->>'store_name') as name, jsonb_agg(line order by line->>'id') as lines,
     sum((line->>'unit_price')::numeric*(line->>'quantity')::int) as amount
   from jsonb_array_elements(quote->'items') line
   join public.product_variants v on v.id=(line->>'id')::uuid
   join public.products p on p.id=v.product_id group by p.store_id order by p.store_id
 loop
   running := running + shop.amount;
   fee := round((quote->>'buyer_fee')::numeric * running / (quote->>'subtotal')::numeric,2)-allocated;
   insert into public.order_requests(buyer_id,batch_id,store_id,store_name,method,delivery_address,items,subtotal,buyer_fee,delivery_fee)
   values(actor,p_batch,shop.store_id,shop.name,p_method,addr,shop.lines,shop.amount,fee,
    round((quote->>'delivery_fee')::numeric*running/(quote->>'subtotal')::numeric,2)
    -round((quote->>'delivery_fee')::numeric*(running-shop.amount)/(quote->>'subtotal')::numeric,2));
   allocated := allocated + fee;
 end loop;
end;
$$;

create function marketplace_private.decide_request(p_id uuid,p_action text,p_reason text)
returns void language plpgsql security definer set search_path='' as $$
declare
 r public.order_requests;
begin
 if auth.uid() is null or not marketplace_private.is_active_account() then raise exception 'Acesso negado.'; end if;
 select * into r from public.order_requests where id=p_id and (
   (p_action='cancelled' and buyer_id=auth.uid()) or
   (p_action in ('accepted','declined') and marketplace_private.can_manage_store_products(store_id))
 ) for update;
 if not found then raise exception 'Solicitação indisponível.'; end if;
 if r.status=p_action then return; end if;
 if r.status<>'pending' and not (r.status='accepted' and p_action='cancelled') then raise exception 'Esta solicitação já foi respondida.'; end if;
 if p_action='accepted' and exists (
   select from jsonb_array_elements(r.items) line
   where not exists (
    select from public.product_variants v join marketplace_private.catalog_products p on p.id=v.product_id
    where v.id=(line->>'id')::uuid and p.store_id=r.store_id and v.active and not p.temporarily_closed
      and v.stock_quantity-v.reserved_quantity >= (line->>'quantity')::int
      and case when r.method='pickup' then p.pickup and p.pickup_address=line->>'pickup_address' else p.delivery end
   )
 ) then raise exception 'Confira o estoque, o endereço de retirada e a disponibilidade antes de aceitar.'; end if;
 update public.order_requests set status=p_action, decided_at=now(),
 reason=case when p_action='declined' then nullif(left(trim(p_reason),500),'') end where id=r.id;
end;
$$;
create function public.submit_requests(p_batch uuid,p_items jsonb,p_method text,p_address uuid,p_quote jsonb)
returns void language sql set search_path='' as $$
select marketplace_private.submit_requests(p_batch,p_items,p_method,p_address,p_quote);
$$;
create function public.decide_request(p_id uuid,p_action text,p_reason text default null)
returns void language sql set search_path='' as $$
select marketplace_private.decide_request(p_id,p_action,p_reason);
$$;
revoke execute on function public.submit_requests(uuid,jsonb,text,uuid,jsonb), marketplace_private.submit_requests(uuid,jsonb,text,uuid,jsonb), public.decide_request(uuid,text,text), marketplace_private.decide_request(uuid,text,text) from public,anon,authenticated;
grant execute on function public.submit_requests(uuid,jsonb,text,uuid,jsonb), marketplace_private.submit_requests(uuid,jsonb,text,uuid,jsonb), public.decide_request(uuid,text,text), marketplace_private.decide_request(uuid,text,text) to authenticated;
