create table public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  subject text not null check (char_length(btrim(subject)) between 3 and 120),
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index support_tickets_requester on public.support_tickets(requester_id, updated_at desc, id);
create index support_tickets_active on public.support_tickets(status, updated_at desc, id);

create table public.support_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender text not null check (sender in ('requester', 'support')),
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  created_at timestamptz not null default now()
);
create index support_messages_ticket on public.support_messages(ticket_id, created_at, id);

alter table public.support_tickets enable row level security;
alter table public.support_messages enable row level security;
revoke all on public.support_tickets, public.support_messages from public, anon, authenticated;
grant select on public.support_tickets, public.support_messages to authenticated;

create policy support_ticket_read on public.support_tickets for select to authenticated
using ((select marketplace_private.is_admin()) or (
  requester_id = (select auth.uid()) and (select marketplace_private.is_active_account())
));
create policy support_message_read on public.support_messages for select to authenticated
using (exists (select 1 from public.support_tickets t where t.id = ticket_id));

create function marketplace_private.support_open(p_subject text,p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  ticket_id uuid;
begin
  if actor is null or not marketplace_private.is_active_account() then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  if char_length(btrim(coalesce(p_subject, ''))) not between 3 and 120
    or char_length(btrim(coalesce(p_body, ''))) not between 1 and 3000 then
    raise exception 'Confira o assunto e a mensagem.';
  end if;
  perform pg_advisory_xact_lock(hashtextextended('support:' || actor::text, 0));
  if (select count(*) from public.support_tickets
      where requester_id = actor and created_at >= now() - interval '1 hour') >= 5 then
    raise exception 'Você já abriu cinco chamados na última hora. Aguarde para abrir outro.';
  end if;
  insert into public.support_tickets(requester_id, subject) values (actor, btrim(p_subject))
    returning id into ticket_id;
  insert into public.support_messages(ticket_id, sender, body)
    values (ticket_id, 'requester', btrim(p_body));
  return ticket_id;
end;
$$;

create function marketplace_private.support_action(p_ticket uuid,p_action text,p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  actor uuid := auth.uid();
  staff boolean := marketplace_private.is_admin();
  ticket public.support_tickets;
begin
  if actor is null or not marketplace_private.is_active_account() then
    raise exception 'Acesso negado.' using errcode = '42501';
  end if;
  select * into ticket from public.support_tickets
    where id = p_ticket and (requester_id = actor or staff) for update;
  if not found then raise exception 'Acesso negado.' using errcode = '42501'; end if;
  if ticket.status <> 'open' then raise exception 'Este chamado está encerrado.'; end if;

  if p_action = 'reply' then
    if char_length(btrim(coalesce(p_body, ''))) not between 1 and 3000 then
      raise exception 'Informe uma mensagem de até 3.000 caracteres.';
    end if;
    if (select count(*) from public.support_messages
        where ticket_id = p_ticket and created_at >= now() - interval '1 minute') >= 10 then
      raise exception 'Aguarde um minuto antes de enviar outra mensagem.';
    end if;
    insert into public.support_messages(ticket_id, sender, body)
      values (p_ticket, case when staff and ticket.requester_id <> actor then 'support' else 'requester' end, btrim(p_body));
    update public.support_tickets set updated_at = now() where id = p_ticket;
  elsif p_action = 'close' and staff then
    update public.support_tickets set updated_at = now(), status = 'closed' where id = p_ticket;
    insert into marketplace_private.admin_audit_log(actor_id, action, resource_table, resource_id, before_state, after_state)
      values (actor,'support_ticket_closed','support_tickets',p_ticket,'{"status":"open"}','{"status":"closed"}');
  else
    raise exception 'Ação indisponível.' using errcode = '42501';
  end if;
end;
$$;

create function public.support_open(p_subject text,p_body text) returns uuid
language sql set search_path = '' as $$
  select marketplace_private.support_open(p_subject,p_body);
$$;

create function public.support_action(p_ticket uuid,p_action text,p_body text default null) returns void
language sql set search_path = '' as $$
  select marketplace_private.support_action(p_ticket,p_action,p_body);
$$;

revoke execute on function marketplace_private.support_open(text,text), marketplace_private.support_action(uuid,text,text),
  public.support_open(text,text), public.support_action(uuid,text,text) from public, anon, authenticated;
grant execute on function marketplace_private.support_open(text,text), marketplace_private.support_action(uuid,text,text),
  public.support_open(text,text), public.support_action(uuid,text,text) to authenticated;
