"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../lib/buyer";
import { supabase } from "../lib/supabase";

const pageSize = 20;
const formatDate = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short", timeStyle: "short", timeZone: "America/Bahia",
});

export default function SupportDesk({ staff = false }) {
  const user = useBuyer();
  const [list, setList] = useState(null);
  const [thread, setThread] = useState(null);
  const [selected, setSelected] = useState("");
  const [filter, setFilter] = useState("open");
  const [page, setPage] = useState(0);
  const [version, setVersion] = useState(0);
  const [messageLimit, setMessageLimit] = useState(30);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      let query = supabase.from("support_tickets").select("id, subject, status, updated_at");
      if (staff) query = query.eq("status", filter);
      else query = query.eq("requester_id", user.id);
      const { data, error } = await query.order("updated_at", { ascending: false }).order("id")
        .range(page * pageSize, page * pageSize + pageSize);
      if (!active) return;
      if (error) setNotice({ error: true, text: "Não foi possível carregar os chamados." });
      else setList({ userId: user.id, rows: data.slice(0, pageSize), more: data.length > pageSize });
    }
    load();
    return () => { active = false; };
  }, [user, staff, filter, page, version]);

  useEffect(() => {
    if (!user || !selected) return;
    let active = true;
    async function loadThread() {
      const [ticket, messages] = await Promise.all([
        supabase.from("support_tickets").select("id, subject, status").eq("id", selected).single(),
        supabase.from("support_messages").select("id, sender, body, created_at").eq("ticket_id", selected)
          .order("created_at", { ascending: false }).order("id", { ascending: false }).limit(messageLimit + 1),
      ]);
      if (!active) return;
      if (ticket.error || messages.error) {
        setNotice({ error: true, text: "Não foi possível carregar este chamado." });
        return;
      }
      setThread({
        id: selected, userId: user.id, ticket: ticket.data,
        messages: messages.data.slice(0, messageLimit).reverse(), more: messages.data.length > messageLimit,
      });
    }
    loadThread();
    return () => { active = false; };
  }, [user, selected, version, messageLimit]);

  function choose(id) {
    setThread(null);
    setNotice(null);
    setMessageLimit(30);
    setSelected(id);
  }

  async function perform(operation, confirmation) {
    setBusy(true);
    setNotice(null);
    try {
      const { data, error } = await operation();
      if (error) throw error;
      setVersion((current) => current + 1);
      setNotice({ text: confirmation });
      return { data };
    } catch (error) {
      setNotice({ error: true, text: error.code === "P0001" ? error.message : "Não foi possível concluir a ação." });
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function open(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const success = await perform(() => supabase.rpc("support_open", {
      p_subject: fields.get("subject").trim(), p_body: fields.get("body").trim(),
    }), "Chamado aberto.");
    if (success) {
      setPage(0);
      setSelected(success.data);
      setMessageLimit(30);
      form.reset();
    }
  }

  async function reply(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form).get("body").trim();
    const success = await perform(() => supabase.rpc("support_action", {
      p_ticket: selected, p_action: "reply", p_body: body,
    }), "Mensagem enviada.");
    if (success) form.reset();
  }

  function close() {
    return perform(() => supabase.rpc("support_action", {
      p_ticket: selected, p_action: "close",
    }), "Chamado encerrado.");
  }

  if (user === undefined) return <p role="status">Carregando…</p>;
  if (!user) return <Link className="btn-primary" href="/login">Entre para falar com o atendimento</Link>;
  const currentList = list?.userId === user.id ? list : null;
  const currentThread = thread?.userId === user.id && thread.id === selected ? thread : null;

  return (
    <>
      {notice && <p className="commerce-notice" role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      {!staff && (
        <form className="card commerce-form" onSubmit={open}>
          <label>Assunto<input name="subject" required minLength={3} maxLength={120} /></label>
          <label>Como podemos ajudar?<textarea name="body" rows={3} required maxLength={3000} /></label>
          <button className="btn-primary" disabled={busy}>Abrir chamado</button>
        </form>
      )}
      <h2>{staff ? "Chamados recebidos" : "Meus chamados"}</h2>
      {staff && (
        <label>Situação <select value={filter} onChange={(event) => {
          setFilter(event.target.value);
          setPage(0);
          choose("");
        }}><option value="open">Em aberto</option><option value="closed">Encerrados</option></select></label>
      )}
      {!currentList && !notice && <p role="status">Carregando chamados…</p>}
      {currentList?.rows.length === 0 && <p className="card empty-state">Nenhum chamado nesta página.</p>}
      {currentList && (
        <ul className="catalog-grid">
          {currentList.rows.map((ticket) => (
            <li key={ticket.id} className="card catalog-card-text">
              <strong>{ticket.subject}</strong>
              <p>{ticket.status === "open" ? "Em aberto" : "Encerrado"}</p>
              <p>{formatDate.format(new Date(ticket.updated_at))}</p>
              <button type="button" className="btn-primary" disabled={busy} onClick={() => choose(ticket.id)}>Ver chamado</button>
            </li>
          ))}
        </ul>
      )}
      <nav className="commerce-pagination" aria-label="Páginas de chamados">
        {page > 0 && <button className="btn-primary" onClick={() => setPage(page - 1)}>Anterior</button>}
        {currentList?.more && <button className="btn-primary" onClick={() => setPage(page + 1)}>Próxima</button>}
      </nav>
      {selected && !currentThread && !notice && <p role="status">Carregando conversa…</p>}
      {currentThread && (
        <section className="commerce-stack">
          <h2>{currentThread.ticket.subject}</h2>
          {currentThread.more && messageLimit < 990 &&
            <div><button className="btn-primary" onClick={() => setMessageLimit(messageLimit + 30)}>Mostrar mensagens anteriores</button></div>}
          <ol className="commerce-stack support-messages">
            {currentThread.messages.map((message) => (
              <li className="card catalog-card-text" key={message.id}>
                <strong>{message.sender === "support" ? "Atendimento" : staff ? "Solicitante" : "Você"}</strong>
                <time dateTime={message.created_at}>{formatDate.format(new Date(message.created_at))}</time>
                <p className="product-description">{message.body}</p>
              </li>
            ))}
          </ol>
          {currentThread.ticket.status === "open" ? (
            <>
              <form className="card commerce-form" onSubmit={reply}>
                <label>Mensagem<textarea name="body" required maxLength={3000} rows={3} /></label>
                <button className="btn-primary" disabled={busy}>Enviar mensagem</button>
              </form>
              {staff && <div><button className="btn-primary" disabled={busy} onClick={close}>Encerrar chamado</button></div>}
            </>
          ) : <p>Chamado encerrado.</p>}
        </section>
      )}
    </>
  );
}
