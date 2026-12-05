create table public.buyer_favorites (
  buyer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (buyer_id, product_id)
);
create index buyer_favorites_product on public.buyer_favorites(product_id);
create index buyer_favorites_recent on public.buyer_favorites(buyer_id, created_at desc, product_id);

create table public.buyer_addresses (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 60),
  recipient text not null check (char_length(btrim(recipient)) between 1 and 120),
  street text not null check (char_length(btrim(street)) between 1 and 150),
  street_number text not null check (char_length(btrim(street_number)) between 1 and 20),
  neighborhood text not null check (char_length(btrim(neighborhood)) between 1 and 100),
  postal_code text not null check (postal_code ~ '^[0-9]{8}$'),
  complement text check (complement is null or char_length(complement) <= 150),
  created_at timestamptz not null default now()
);
create index buyer_addresses_recent on public.buyer_addresses(buyer_id, created_at desc, id);

alter table public.buyer_favorites enable row level security;
alter table public.buyer_addresses enable row level security;
revoke all on public.buyer_favorites, public.buyer_addresses from public, anon, authenticated;
grant select, delete on public.buyer_favorites, public.buyer_addresses to authenticated;
grant insert(product_id) on public.buyer_favorites to authenticated;
grant insert(label, recipient, street, street_number, neighborhood, postal_code, complement),
      update(label, recipient, street, street_number, neighborhood, postal_code, complement)
      on public.buyer_addresses to authenticated;

create policy favorite_read on public.buyer_favorites for select to authenticated
  using (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));
create policy favorite_save on public.buyer_favorites for insert to authenticated
  with check (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account())
    and marketplace_private.catalog_product(product_id) is not null);
create policy favorite_remove on public.buyer_favorites for delete to authenticated
  using (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));

create policy address_read on public.buyer_addresses for select to authenticated
  using (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));
create policy address_save on public.buyer_addresses for insert to authenticated
  with check (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));
create policy address_edit on public.buyer_addresses for update to authenticated
  using (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()))
  with check (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));
create policy address_remove on public.buyer_addresses for delete to authenticated
  using (buyer_id = (select auth.uid()) and (select marketplace_private.is_active_account()));
