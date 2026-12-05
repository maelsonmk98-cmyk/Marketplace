"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";

export default function PasswordRecovery() {
  const dialog = useRef(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" && !dialog.current?.open) dialog.current?.showModal();
    });
    return () => data.subscription.unsubscribe();
  }, []);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = form.get("password");
    if (password !== form.get("confirmation")) {
      setMessage("As senhas precisam ser iguais.");
      return;
    }
    setBusy(true);
    setMessage("");
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setMessage("Não foi possível salvar a senha. Confira os requisitos ou solicite outro link.");
        return;
      }
      await supabase.auth.signOut({ scope: "global" });
      window.location.assign("/login");
    } finally {
      setBusy(false);
    }
  }

  async function cancel() {
    setBusy(true);
    try {
      await supabase.auth.signOut({ scope: "local" });
      window.location.assign("/login");
    } finally {
      setBusy(false);
    }
  }

  return (
    <dialog ref={dialog} className="card recovery-dialog" aria-labelledby="recovery-title" onCancel={(event) => event.preventDefault()}>
      <h2 id="recovery-title">Redefinir senha</h2>
      <form className="auth-form" onSubmit={save}>
        <label>Nova senha<input type="password" name="password" autoComplete="new-password" minLength={8} required /></label>
        <label>Confirmar nova senha<input type="password" name="confirmation" autoComplete="new-password" minLength={8} required /></label>
        {message && <p role="alert">{message}</p>}
        <button type="submit" className="btn-primary" disabled={busy}>Salvar nova senha</button>
        <button type="button" className="btn-primary" disabled={busy} onClick={cancel}>Cancelar</button>
      </form>
    </dialog>
  );
}
