-- Administrative policies and RPCs require a verified second factor.
create or replace function marketplace_private.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select auth.jwt()) ->> 'aal' = 'aal2', false)
    and exists (
      select 1 from public.profiles
      where id = (select auth.uid()) and role = 'admin' and active
    );
$$;
