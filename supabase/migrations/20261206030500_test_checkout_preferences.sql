create table public.mp_test_checkouts (
  order_id uuid primary key references public.order_requests(id),
  merchant text not null,
  preference_id text not null unique,
  checkout_url text not null check (checkout_url like 'https://sandbox.mercadopago.com.br/%')
);
alter table public.mp_test_checkouts enable row level security;
revoke all on public.mp_test_checkouts from public,anon,authenticated;
grant select,insert on public.mp_test_checkouts to service_role;
