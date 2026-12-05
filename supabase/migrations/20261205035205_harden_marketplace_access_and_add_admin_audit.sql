-- Keep policy helpers outside the Data API while preserving their policy dependencies.
set local lock_timeout = '5s';

create schema marketplace_private;
revoke all on schema marketplace_private from public, anon, authenticated;
grant usage on schema marketplace_private to authenticated, service_role;

alter function public.can_manage_product_image(uuid,uuid) set schema marketplace_private;
alter function public.can_manage_product_variant(uuid) set schema marketplace_private;
alter function public.can_manage_product(uuid) set schema marketplace_private;
alter function public.can_manage_store_hours(uuid) set schema marketplace_private;
alter function public.can_manage_store_image(text) set schema marketplace_private;
alter function public.can_manage_store_products(uuid) set schema marketplace_private;
alter function public.can_view_store_image(text) set schema marketplace_private;
alter function public.is_admin() set schema marketplace_private;
alter function public.is_approved_seller() set schema marketplace_private;

-- The administration screens use this RPC. Policies still reference the moved
-- function through its original OID.
create function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $is_admin$
  select marketplace_private.is_admin();
$is_admin$;

revoke all on function public.is_admin() from public, anon, authenticated, service_role;
grant execute on function public.is_admin() to authenticated, service_role;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_product_image(p_product_id uuid, p_variant_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
        marketplace_private.can_manage_product(p_product_id)
        AND (
            p_variant_id IS NULL
            OR EXISTS (
                SELECT 1
                FROM public.product_variants AS v
                WHERE v.id = p_variant_id
                AND v.product_id = p_product_id
            )
        );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_product_variant(p_variant_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.product_variants AS v
        WHERE v.id = p_variant_id
        AND marketplace_private.can_manage_product(
            v.product_id
        )
    );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_product(p_product_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT EXISTS (
        SELECT 1
        FROM public.products AS p
        WHERE p.id = p_product_id
        AND marketplace_private.can_manage_store_products(
            p.store_id
        )
    );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_store_hours(p_store_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
        marketplace_private.is_approved_seller()
        AND EXISTS (
            SELECT 1
            FROM public.stores AS s
            WHERE s.id = p_store_id
            AND s.seller_id = auth.uid()
            AND s.status <> 'suspended'
        );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_store_image(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
        marketplace_private.is_approved_seller()
        AND EXISTS (
            SELECT 1
            FROM public.stores AS s
            WHERE s.seller_id = auth.uid()
            AND s.status <> 'suspended'
            AND s.id::text =
                split_part(object_name, '/', 1)
        );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_manage_store_products(p_store_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT
        marketplace_private.is_approved_seller()
        AND EXISTS (
            SELECT 1
            FROM public.stores AS s
            WHERE s.id = p_store_id
            AND s.seller_id = auth.uid()
            AND s.status IN (
                'draft',
                'active',
                'inactive'
            )
        );
$function$;

CREATE OR REPLACE FUNCTION marketplace_private.can_view_store_image(object_name text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$

    SELECT
        public.is_admin()
        OR (
            marketplace_private.is_approved_seller()
            AND EXISTS (
                SELECT 1
                FROM public.stores AS s
                WHERE s.seller_id = auth.uid()
                AND s.id::text =
                    split_part(object_name, '/', 1)
            )
        );

$function$;

CREATE OR REPLACE FUNCTION public.create_my_store()
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user_id UUID;
    v_application public.seller_applications%ROWTYPE;
    v_store_id UUID;
    v_slug TEXT;
BEGIN

    v_user_id := auth.uid();

    IF v_user_id IS NULL THEN
        RAISE EXCEPTION
            'Usuário não autenticado.';
    END IF;

    IF NOT marketplace_private.is_approved_seller() THEN
        RAISE EXCEPTION
            'Somente vendedores aprovados podem criar lojas.';
    END IF;

    -- Localizar o cadastro comercial aprovado

    SELECT *
    INTO v_application
    FROM public.seller_applications
    WHERE user_id = v_user_id
    AND status = 'approved'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Cadastro comercial aprovado não encontrado.';
    END IF;

    -- Verificar se o vendedor já possui uma loja

    SELECT id
    INTO v_store_id
    FROM public.stores
    WHERE seller_id = v_user_id;

    IF FOUND THEN
        RETURN v_store_id;
    END IF;

    -- Gerar endereço exclusivo da loja

    v_slug := trim(
        BOTH '-' FROM regexp_replace(
            lower(v_application.business_name),
            '[^a-z0-9]+',
            '-',
            'g'
        )
    );

    IF v_slug IS NULL OR v_slug = '' THEN
        v_slug := 'loja';
    END IF;

    v_store_id := gen_random_uuid();

    v_slug := v_slug || '-' || v_store_id::text;

    -- Criar loja utilizando o cadastro comercial

    INSERT INTO public.stores (
        id,
        seller_id,
        application_id,
        name,
        slug,
        description,
        category_id,
        city_id,
        phone,
        instagram,
        address,
        address_number,
        complement,
        neighborhood,
        postal_code,
        has_physical_store,
        delivery_enabled,
        pickup_enabled,
        status
    )
    VALUES (
        v_store_id,
        v_user_id,
        v_application.id,
        v_application.business_name,
        v_slug,
        v_application.description,
        v_application.category_id,
        v_application.city_id,
        v_application.phone,
        v_application.instagram,
        v_application.address,
        v_application.address_number,
        v_application.complement,
        v_application.neighborhood,
        v_application.postal_code,
        COALESCE(
            v_application.has_physical_store,
            false
        ),
        false,
        false,
        'draft'
    );

    RETURN v_store_id;

END;
$function$;

CREATE OR REPLACE FUNCTION public.set_my_store_availability(p_closed boolean, p_reason text DEFAULT NULL::text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN

    IF NOT COALESCE(
        marketplace_private.is_approved_seller(),
        false
    ) THEN
        RAISE EXCEPTION 'Acesso não autorizado.';
    END IF;

    IF p_closed IS NULL THEN
        RAISE EXCEPTION 'Status inválido.';
    END IF;

    IF char_length(
        COALESCE(p_reason, '')
    ) > 300 THEN
        RAISE EXCEPTION
        'O motivo deve ter até 300 caracteres.';
    END IF;

    UPDATE public.stores
    SET
        temporarily_closed = p_closed,
        temporary_closure_reason =
            CASE
                WHEN p_closed THEN
                    NULLIF(trim(p_reason), '')
                ELSE NULL
            END
    WHERE seller_id = auth.uid()
    AND status <> 'suspended';

    IF NOT FOUND THEN
        RAISE EXCEPTION
        'Loja não encontrada ou indisponível.';
    END IF;

    RETURN true;

END;
$function$;

create function marketplace_private.is_active_account()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid()) and active is true
  );
$$;

revoke all on function marketplace_private.is_active_account() from public, anon, authenticated, service_role;
grant execute on function marketplace_private.is_active_account() to authenticated;

-- Keep the owner's profile SELECT available so the app can detect deactivation.
-- The other private tables and Storage already use live admin/seller checks.
create policy active_account_profile_update
on public.profiles as restrictive for update to authenticated
using ((select marketplace_private.is_active_account()))
with check ((select marketplace_private.is_active_account()));

create policy active_account_seller_applications
on public.seller_applications as restrictive for all to authenticated
using ((select marketplace_private.is_active_account()))
with check ((select marketplace_private.is_active_account()));

create table marketplace_private.admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default clock_timestamp(),
  actor_id uuid not null,
  action text not null,
  resource_table text not null,
  resource_id uuid not null,
  before_state jsonb,
  after_state jsonb not null
);

create index admin_audit_log_resource_idx
  on marketplace_private.admin_audit_log (resource_table, resource_id, occurred_at desc);

alter table marketplace_private.admin_audit_log enable row level security;
revoke all on table marketplace_private.admin_audit_log from public, anon, authenticated, service_role;

-- Record completed admin changes in the same transaction. Store only
-- statuses and flags, keeping contact details and free-text reasons out.
create function marketplace_private.record_admin_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  event_action text;
  previous_state jsonb;
  next_state jsonb;
begin
  if actor is null or not marketplace_private.is_admin() then
    return new;
  end if;

  case tg_table_name
    when 'profiles' then
      if (old.active, old.role) is not distinct from (new.active, new.role) then
        return new;
      end if;
      event_action := case when old.active is distinct from new.active
                           then 'user_status_changed' else 'user_role_changed' end;
      previous_state := jsonb_build_object('active', old.active, 'role', old.role);
      next_state := jsonb_build_object('active', new.active, 'role', new.role);

    when 'seller_applications' then
      if (old.status, old.rejection_reason, old.reviewed_by, old.reviewed_at)
         is not distinct from
         (new.status, new.rejection_reason, new.reviewed_by, new.reviewed_at) then
        return new;
      end if;
      event_action := 'seller_application_reviewed';
      previous_state := jsonb_build_object('status', old.status);
      next_state := jsonb_build_object('status', new.status);

    when 'stores' then
      if (to_jsonb(old) - 'updated_at') = (to_jsonb(new) - 'updated_at') then
        return new;
      end if;
      event_action := case when (old.status, old.suspension_reason, old.published_at)
                                is distinct from (new.status, new.suspension_reason, new.published_at)
                           then 'store_status_changed' else 'store_updated' end;
      previous_state := jsonb_build_object('status', old.status);
      next_state := jsonb_build_object('status', new.status);

    when 'categories' then
      event_action := 'category_created';
      if tg_op = 'UPDATE' then
        if old is not distinct from new then
          return new;
        end if;
        event_action := 'category_updated';
        previous_state := jsonb_build_object('active', old.active);
      end if;
      next_state := jsonb_build_object('active', new.active);

    else
      raise exception 'Unexpected administrative audit table: %', tg_table_name;
  end case;

  insert into marketplace_private.admin_audit_log
    (actor_id, action, resource_table, resource_id, before_state, after_state)
  values (actor, event_action, tg_table_name, new.id, previous_state, next_state);

  return new;
end;
$$;

revoke all on function marketplace_private.record_admin_change() from public, anon, authenticated, service_role;

create trigger audit_admin_profile_change
after update of active, role on public.profiles
for each row execute function marketplace_private.record_admin_change();

create trigger audit_admin_seller_review
after update of status, rejection_reason, reviewed_by, reviewed_at on public.seller_applications
for each row execute function marketplace_private.record_admin_change();

create trigger audit_admin_store_change
after update on public.stores
for each row execute function marketplace_private.record_admin_change();

create trigger audit_admin_category_change
after insert or update on public.categories
for each row execute function marketplace_private.record_admin_change();

notify pgrst, 'reload schema';
