"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../lib/buyer";
import { supabase } from "../lib/supabase";

export default function FavoriteButton({ productId }) {
  const user = useBuyer();
  const [saved, setSaved] = useState(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setSaved(null);
    setMessage("");
    async function load() {
      const { data, error } = await supabase.from("buyer_favorites").select("product_id").eq("product_id", productId).maybeSingle();
      if (!active) return;
      if (error) setMessage("Não foi possível consultar seus favoritos.");
      else setSaved({ userId: user.id, value: Boolean(data) });
    }
    load();
    return () => { active = false; };
  }, [productId, user]);

  async function toggle() {
    setBusy(true);
    setMessage("");
    try {
      const { error } = await (saved.value
        ? supabase.from("buyer_favorites").delete().eq("product_id", productId)
        : supabase.from("buyer_favorites").insert({ product_id: productId }));
      if (error && error.code !== "23505") throw error;
      setSaved({ userId: user.id, value: !saved.value });
    } catch {
      setMessage("Não foi possível alterar seus favoritos.");
    } finally {
      setBusy(false);
    }
  }

  if (user === undefined) return null;
  if (!user) return <Link href="/login">Entre para salvar nos favoritos</Link>;
  return (
    <div>
      {saved?.userId === user.id && <button type="button" className="btn-primary" aria-pressed={saved.value} disabled={busy} onClick={toggle}>
        {saved.value ? "Remover dos favoritos" : "Salvar nos favoritos"}
      </button>}
      {message && <p role="alert">{message}</p>}
    </div>
  );
}
