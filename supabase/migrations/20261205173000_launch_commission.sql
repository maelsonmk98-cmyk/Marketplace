alter table public.marketplace_fees
  add column commission_enabled boolean not null default false,
  add column commission_bps integer not null default 800 check (commission_bps between 0 and 10000);
grant update (commission_enabled, commission_bps) on public.marketplace_fees to authenticated;

create or replace function marketplace_private.record_marketplace_fees() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new is distinct from old then
    new.updated_at := clock_timestamp();
    insert into marketplace_private.admin_audit_log
      (actor_id, action, resource_table, resource_id, before_state, after_state)
    values (auth.uid(), 'marketplace_fees_updated', 'marketplace_fees', new.id, to_jsonb(old), to_jsonb(new));
  end if;
  return new;
end;
$$;

alter table public.order_requests
  add column commission_bps integer not null default 0 check (commission_bps between 0 and 10000),
  add column commission_amount numeric generated always as (round(subtotal * commission_bps / 10000, 2)) stored;

create function marketplace_private.snapshot_request_commission() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  select case when commission_enabled then commission_bps else 0 end into strict new.commission_bps
    from public.marketplace_fees;
  return new;
end;
$$;
revoke all on function marketplace_private.snapshot_request_commission() from public, anon, authenticated;
create trigger snapshot_request_commission before insert on public.order_requests
  for each row execute function marketplace_private.snapshot_request_commission();
