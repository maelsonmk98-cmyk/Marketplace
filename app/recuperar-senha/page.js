"use client";

import Link from "next/link";
import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function RecoveryPage() {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  async function send(event) {
    event.preventDefault();
    const email = new FormData(event.currentTarget).get("email").trim();
    setBusy(true);
    setNotice(null);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
      if (error && error.code !== "user_not_found") throw error;
      setNotice({ message: "Se o e-mail estiver cadastrado, você receberá um link para redefinir sua senha." });
    } catch {
      setNotice({ error: true, message: "Não foi possível solicitar o link agora. Aguarde e tente novamente." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/login" className="auth-back">← Voltar para entrar</Link>
      <div className="auth-card">
        <h1>Recuperar senha</h1>
        <form className="auth-form" onSubmit={send}>
          <label>E-mail da sua conta<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <button className="btn-primary" disabled={busy}>Enviar link</button>
        </form>
        {notice && <p role={notice.error ? "alert" : "status"}>{notice.message}</p>}
      </div>
    </main>
  );
}
