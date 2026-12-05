"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../../lib/buyer";
import { supabase } from "../../lib/supabase";

export default function AccountPage() {
  const user = useBuyer();
  const [profile, setProfile] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("profiles").select("id, full_name, phone, active").eq("id", user.id).single();
      if (!active) return;
      if (error || !data.active) setNotice({ error: true, message: "O perfil está indisponível." });
      else setProfile(data);
    }
    load();
    return () => { active = false; };
  }, [user]);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const phone = form.get("phone").trim();
    if (name.length < 2 || (phone && !/^[0-9()+ .-]{8,20}$/.test(phone))) {
      setNotice({ error: true, message: "Confira o nome e o telefone." });
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const { data, error } = await supabase.from("profiles").update({
        full_name: name, phone: phone || null,
      }).eq("id", user.id).select("id, full_name, phone, active").single();
      if (error) throw error;
      setProfile(data);
      setNotice({ message: "Perfil atualizado." });
    } catch {
      setNotice({ error: true, message: "Não foi possível salvar o perfil." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Minha conta</h1>
      {user === null && <Link href="/login" className="btn-primary">Entrar na minha conta</Link>}
      {notice && <p role={notice.error ? "alert" : "status"}>{notice.message}</p>}
      {(user === undefined || (user && !profile && !notice)) && <p role="status">Carregando…</p>}
      {profile && profile.id === user?.id && (
        <>
          <p>{user.email}</p>
          <form className="card commerce-form" onSubmit={save}>
            <label>Nome<input name="name" autoComplete="name" required minLength={2} maxLength={120} defaultValue={profile.full_name} /></label>
            <label>Telefone<input name="phone" type="tel" autoComplete="tel" maxLength={20} defaultValue={profile.phone ?? ""} /></label>
            <button className="btn-primary" disabled={busy}>Salvar perfil</button>
          </form>
          <div className="commerce-actions">
            <Link href="/enderecos">Meus endereços</Link>
            <Link href="/recuperar-senha">Redefinir senha</Link>
          </div>
        </>
      )}
    </main>
  );
}
