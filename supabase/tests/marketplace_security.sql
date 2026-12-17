-- Run with a database owner on the existing Marketplace schema.
-- All fixtures and audit rows created by these checks are rolled back.
begin;
set local plpgsql.check_asserts = on;

do $tests$
declare
  fixture_admin uuid := gen_random_uuid();
  fixture_seller uuid := gen_random_uuid();
  fixture_buyer uuid := gen_random_uuid();
  fixture_category uuid := gen_random_uuid();
  fixture_city uuid;
  fixture_application uuid;
  fixture_store uuid;
  fixture_product uuid;
  fixture_variant uuid;
  fixture_image uuid;
  affected bigint;
  result jsonb;
begin
  select id into strict fixture_city from public.cities where slug = 'barra-da-estiva';
  insert into auth.users (id) values (fixture_admin), (fixture_seller), (fixture_buyer);
  update public.profiles set role = 'admin' where id = fixture_admin;
  assert (select count(*) from public.profiles
          where id in (fixture_buyer, fixture_seller) and active and role = 'buyer') = 2,
    'O trigger de cadastro não criou os perfis compradores';

  set local role authenticated;
  perform set_config('request.jwt.claim.sub', fixture_admin::text, true);
  assert public.is_admin(), 'O painel deixou de reconhecer um administrador ativo';

  insert into public.categories (id, name, slug)
  values (fixture_category, 'Teste de segurança', 'teste-seguranca-' || fixture_category);
  update public.categories set name = 'Teste de regressão' where id = fixture_category;

  perform set_config('request.jwt.claim.sub', fixture_buyer::text, true);
  assert not public.is_admin(), 'Comprador reconhecido como administrador';
  begin
    perform public.admin_set_user_status(fixture_seller, false);
    raise exception 'Comprador conseguiu executar uma ação administrativa';
  exception when raise_exception then
    if sqlerrm <> 'Acesso não autorizado' then
      raise;
    end if;
  end;

  perform set_config('request.jwt.claim.sub', fixture_seller::text, true);
  update public.profiles set full_name = 'Perfil de teste' where id = fixture_seller;
  get diagnostics affected = row_count;
  assert affected = 1, 'Comprador ativo não pôde editar o perfil';
  insert into public.seller_applications
    (user_id, responsible_name, business_name, document_type, document_number, phone,
     email, address, address_number, neighborhood, city_id, category_id, description)
  values
    (fixture_seller, 'Teste SQL', 'Loja de teste', 'CPF', '00000000000', '00000000000',
     'marketplace-test@example.invalid', 'Rua de teste', '1', 'Bairro de teste',
     fixture_city, fixture_category, 'Cadastro temporário para teste de regressão')
  returning id into fixture_application;

  perform set_config('request.jwt.claim.sub', fixture_admin::text, true);
  perform public.admin_review_seller(fixture_application, 'approved');

  perform set_config('request.jwt.claim.sub', fixture_seller::text, true);
  fixture_store := public.create_my_store();
  assert public.create_my_store() = fixture_store, 'Criar a mesma loja deveria ser idempotente';
  assert (select count(*) from public.store_hours where store_id = fixture_store) = 7,
    'O trigger da loja deixou de criar os sete horários';
  update public.store_hours
  set is_open = true, opening_time = '09:00', closing_time = '18:00'
  where store_id = fixture_store and day_of_week = 1;
  get diagnostics affected = row_count;
  assert affected = 1, 'Vendedor ativo não conseguiu atualizar o horário';
  perform public.set_my_store_availability(true, 'Motivo privado de teste');
  assert public.get_store_availability(fixture_store)->>'status' = 'temporarily_closed',
    'Fechamento temporário não apareceu na disponibilidade';
  assert marketplace_private.can_manage_store_image(fixture_store || '/test.png'),
    'O controle usado pelo Storage bloqueou o vendedor ativo';
  assert marketplace_private.can_manage_store_products(fixture_store),
    'O controle do catálogo bloqueou o vendedor ativo';
  insert into public.products (store_id, category_id, name, slug)
  values (fixture_store, fixture_category, 'Produto de teste', 'produto-de-teste')
  returning id into fixture_product;
  insert into public.product_variants (product_id, sku, price)
  values (fixture_product, 'TESTE-' || fixture_product, 10)
  returning id into fixture_variant;
  insert into public.product_images (product_id, variant_id, storage_path)
  values (fixture_product, fixture_variant, fixture_product || '/test.png')
  returning id into fixture_image;
  assert exists (select 1 from public.product_images where id = fixture_image),
    'Vendedor ativo não conseguiu consultar a imagem do catálogo';

  perform set_config('request.jwt.claim.sub', fixture_buyer::text, true);
  assert not exists (select 1 from public.seller_applications where id = fixture_application),
    'Comprador conseguiu consultar solicitação alheia';
  assert not marketplace_private.can_manage_store_image(fixture_store || '/test.png'),
    'Comprador recebeu permissão para gerenciar imagem de loja alheia';
  assert not exists (select 1 from public.products where id = fixture_product),
    'Comprador conseguiu consultar produto em rascunho de outra loja';

  perform set_config('request.jwt.claim.sub', fixture_admin::text, true);
  result := public.admin_set_store_status(fixture_store, 'active');
  assert result->>'status' = 'active', 'Administrador não conseguiu publicar a loja';
  update public.stores set name = 'Loja de teste atualizada' where id = fixture_store;
  get diagnostics affected = row_count;
  assert affected = 1, 'Administrador não conseguiu editar a loja';
  perform public.admin_set_user_status(fixture_seller, false);
  perform public.admin_set_user_status(fixture_seller, false);

  -- Reuse the same authenticated identity after deactivation.
  perform set_config('request.jwt.claim.sub', fixture_seller::text, true);
  assert exists (select 1 from public.profiles where id = fixture_seller and not active),
    'A tela de login perdeu a leitura do status do próprio perfil';
  update public.profiles set full_name = 'Alteração indevida' where id = fixture_seller;
  get diagnostics affected = row_count;
  assert affected = 0, 'Conta inativa conseguiu alterar o próprio perfil';
  assert not exists (select 1 from public.seller_applications where id = fixture_application),
    'Conta inativa conseguiu ler a solicitação comercial';
  assert not exists (select 1 from public.stores where id = fixture_store),
    'Conta inativa conseguiu ler a própria loja';
  assert not exists (select 1 from public.store_hours where store_id = fixture_store),
    'Conta inativa conseguiu ler horários restritos';
  assert not marketplace_private.can_manage_store_image(fixture_store || '/test.png'),
    'Conta inativa manteve permissão de alterar imagens';
  assert not marketplace_private.can_view_store_image(fixture_store || '/test.png'),
    'Conta inativa manteve permissão de consultar imagens privadas';
  assert not marketplace_private.can_manage_store_products(fixture_store),
    'Conta inativa manteve permissão de gerenciar o catálogo';
  assert not exists (select 1 from public.products where id = fixture_product)
     and not exists (select 1 from public.product_variants where id = fixture_variant)
     and not exists (select 1 from public.product_images where id = fixture_image),
    'Conta inativa manteve acesso aos dados do catálogo';
  assert public.get_store_availability(fixture_store)->>'status' = 'unavailable',
    'A consulta de disponibilidade revelou uma loja restrita';
  begin
    perform public.set_my_store_availability(false);
    raise exception 'Conta inativa conseguiu alterar a disponibilidade';
  exception when raise_exception then
    if sqlerrm <> 'Acesso não autorizado.' then
      raise;
    end if;
  end;

  perform set_config('request.jwt.claim.sub', fixture_admin::text, true);
  begin
    perform 1 from marketplace_private.admin_audit_log limit 1;
    raise exception 'Sessão do painel conseguiu ler a tabela privada de auditoria';
  exception when insufficient_privilege then
    null;
  end;
  perform public.admin_set_user_status(fixture_seller, true);

  perform set_config('request.jwt.claim.sub', fixture_seller::text, true);
  assert exists (select 1 from public.seller_applications where id = fixture_application),
    'A reativação não restaurou a leitura da solicitação';
  assert public.set_my_store_availability(false), 'A reativação não restaurou o fluxo da loja';

  set local role anon;
  perform set_config('request.jwt.claim.sub', '', true);
  assert exists (select 1 from public.categories where id = fixture_category),
    'Catálogo público deixou de listar categorias ativas';
  assert not has_function_privilege('public.admin_set_user_status(uuid,boolean)', 'execute'),
    'Anônimo tem permissão para executar a função administrativa';
  assert not has_schema_privilege('marketplace_private', 'usage'),
    'Anônimo tem acesso ao schema privado';

  reset role;
  assert (select count(*) from marketplace_private.admin_audit_log where actor_id = fixture_admin) = 8,
    'A auditoria perdeu eventos ou registrou operações sem mudança';
  assert exists (
    select 1 from marketplace_private.admin_audit_log
    where actor_id = fixture_admin and resource_id = fixture_seller
      and action = 'user_status_changed'
      and before_state->>'active' = 'true' and after_state->>'active' = 'false'
  ), 'A auditoria perdeu ator, alvo ou mudança da desativação';
  assert exists (
    select 1 from marketplace_private.admin_audit_log
    where actor_id = fixture_admin and resource_id = fixture_application
      and action = 'seller_application_reviewed'
      and before_state->>'status' = 'pending' and after_state->>'status' = 'approved'
  ), 'A auditoria não registrou a revisão comercial';
  assert exists (
    select 1 from marketplace_private.admin_audit_log
    where actor_id = fixture_admin and resource_id = fixture_store
      and action = 'store_status_changed'
      and before_state->>'status' = 'draft' and after_state->>'status' = 'active'
  ), 'A auditoria não registrou a publicação da loja';
  assert not has_table_privilege('authenticated', 'marketplace_private.admin_audit_log', 'INSERT,UPDATE,DELETE,TRUNCATE')
     and not has_table_privilege('service_role', 'marketplace_private.admin_audit_log', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE'),
    'Uma função de cliente ou serviço tem acesso direto à tabela de auditoria';
  assert to_regprocedure('public.can_manage_store_image(text)') is null
     and to_regprocedure('public.is_approved_seller()') is null
     and not has_function_privilege('anon', 'public.handle_new_user()', 'execute')
     and not has_function_privilege('authenticated', 'public.handle_new_user()', 'execute'),
    'Uma função interna permaneceu no endpoint público ou recuperou permissões';
end;
$tests$;

select 'marketplace_security_regression_passed' as result;
rollback;
