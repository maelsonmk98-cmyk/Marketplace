"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../../lib/buyer";
import { supabase } from "../../lib/supabase";

const fields = [
  ["label", "Identificação do endereço", 60], ["recipient", "Nome do destinatário", 120],
  ["street", "Rua", 150], ["street_number", "Número", 20], ["neighborhood", "Bairro", 100],
  ["postal_code", "CEP", 9], ["complement", "Complemento (opcional)", 150],
];

export default function AddressesPage() {
  const user = useBuyer();
  const [result, setResult] = useState(null);
  const [editing, setEditing] = useState(null);
  const [notice, setNotice] = useState(null);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("buyer_addresses").select("*").order("created_at", { ascending: false });
      if (!active) return;
      if (error) setNotice({ error: true, message: "Não foi possível carregar seus endereços." });
      else setResult({ userId: user.id, data });
    }
    load();
    return () => { active = false; };
  }, [user, version]);

  async function save(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const address = Object.fromEntries(fields.map(([name]) => [name, form.get(name).trim()]));
    address.postal_code = address.postal_code.replace("-", "");
    address.complement ||= null;
    setNotice(null);
    setBusy(true);
    try {
      const operation = editing
        ? supabase.from("buyer_addresses").update(address).eq("id", editing.id)
        : supabase.from("buyer_addresses").insert(address);
      const { error } = await operation.select("id").single();
      if (error) throw error;
      setEditing(null);
      formElement.reset();
      setVersion((value) => value + 1);
      setNotice({ message: "Endereço salvo." });
    } catch {
      setNotice({ error: true, message: "Não foi possível salvar o endereço. Verifique os campos e tente de novo." });
    } finally {
      setBusy(false);
    }
  }

  async function remove(id) {
    if (!window.confirm("Remover este endereço da sua conta?")) return;
    setNotice(null);
    setBusy(true);
    try {
      const { error } = await supabase.from("buyer_addresses").delete().eq("id", id).select("id").single();
      if (error) throw error;
      if (editing?.id === id) setEditing(null);
      setVersion((value) => value + 1);
      setNotice({ message: "Endereço removido." });
    } catch {
      setNotice({ error: true, message: "Não foi possível remover o endereço." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Meus endereços</h1>
      {user === undefined && <p role="status">Carregando…</p>}
      {user === null && <Link className="btn-primary" href="/login">Entrar para gerenciar endereços</Link>}
      {user && (
        <>
          <p>Endereços de entrega em Barra da Estiva, BA.</p>
          {notice && <p role={notice.error ? "alert" : "status"}>{notice.message}</p>}
          <div className="commerce-stack">
            {result?.userId === user.id && result.data.map((address) => (
              <article className="card catalog-card-text" key={address.id}>
                <h2>{address.label}</h2>
                <p>{address.recipient}</p>
                <p>{address.street}, {address.street_number}{address.complement && ` · ${address.complement}`}</p>
                <p>{address.neighborhood} · {address.postal_code.slice(0, 5)}-{address.postal_code.slice(5)}</p>
                <div className="commerce-actions">
                  <button className="btn-primary" disabled={busy} onClick={() => setEditing(address)}>Editar</button>
                  <button className="btn-primary" disabled={busy} onClick={() => remove(address.id)}>Remover</button>
                </div>
              </article>
            ))}
          </div>
          <h2>{editing ? "Editar endereço" : "Adicionar endereço"}</h2>
          <form className="card commerce-form" key={editing?.id ?? "new"} onSubmit={save}>
            {fields.map(([name, label, max]) => (
              <label key={name}>{label}<input name={name} defaultValue={editing?.[name] ?? ""} maxLength={max}
                required={name !== "complement"} inputMode={name === "postal_code" ? "numeric" : undefined}
                pattern={name === "postal_code" ? "[0-9]{5}-?[0-9]{3}" : undefined} /></label>
            ))}
            <button className="btn-primary" disabled={busy}>Salvar endereço</button>
            {editing && <button type="button" className="btn-primary" disabled={busy} onClick={() => setEditing(null)}>Cancelar edição</button>}
          </form>
        </>
      )}
    </main>
  );
}
