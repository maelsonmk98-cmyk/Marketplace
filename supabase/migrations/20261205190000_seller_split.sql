create table public.mp_store_accounts (
 store_id uuid references public.stores primary key,
 merchant text not null unique,
 credential uuid not null,
 seller_id uuid not null
);
create table public.mp_auth_attempts (
 state uuid primary key default gen_random_uuid(),
 store_id uuid not null references public.stores,
 seller_id uuid not null,
 created_at timestamptz not null default now()
);
alter table public.mp_store_accounts enable row level security;
alter table public.mp_auth_attempts enable row level security;
revoke all on public.mp_store_accounts, public.mp_auth_attempts from public,anon,authenticated;
grant select,insert,update,delete on public.mp_store_accounts,public.mp_auth_attempts to service_role;

create function public.save_mp_store_account(p_store uuid,p_seller uuid,p_merchant text,p_token text)
returns void language plpgsql security definer set search_path='' as $$
declare secret_id uuid;
begin
 perform 1 from public.stores where id=p_store and seller_id=p_seller for update;
 if not found then raise exception 'Loja indisponível'; end if;
 select credential into secret_id from public.mp_store_accounts where store_id=p_store;
 if secret_id is null then
   secret_id := vault.create_secret(p_token);
   insert into public.mp_store_accounts values (p_store,p_merchant,secret_id,p_seller);
 else
   perform vault.update_secret(secret_id,p_token);
   update public.mp_store_accounts set merchant=p_merchant,seller_id=p_seller where store_id=p_store;
 end if;
end; $$;
create function public.read_mp_store_token(p_store uuid)
returns text language sql stable security definer set search_path='' as $$
 select v.decrypted_secret from public.mp_store_accounts a
 join public.stores s on s.id=a.store_id and s.seller_id=a.seller_id
 join vault.decrypted_secrets v on v.id=a.credential where a.store_id=p_store;
$$;
revoke all on function public.save_mp_store_account(uuid,uuid,text,text), public.read_mp_store_token(uuid) from public,anon,authenticated;
grant execute on function public.save_mp_store_account(uuid,uuid,text,text), public.read_mp_store_token(uuid) to service_role;
