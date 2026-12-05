"use client";

import { useCallback, useEffect, useState } from "react";
import { money, signPhotos } from "../../../lib/catalog";
import { supabase } from "../../../lib/supabase";

const labels = { pending: "Aguardando revisão", approved: "Aprovado", rejected: "Reprovado", suspended: "Suspenso" };

function ReviewItem({ item, photos, reload }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function review(event) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    const action = event.nativeEvent.submitter.value;
    const reason = new FormData(event.currentTarget).get("reason").trim();
    try {
      const { error } = await supabase.rpc("change_product_workflow", {
        p_product: item.id, p_action: action, p_reason: reason || null,
      });
      if (error) throw error;
      reload("Revisão registrada.");
    } catch (error) {
      setMessage(error.code === "P0001" ? error.message : "Não foi possível registrar a revisão.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="card catalog-card-text">
      <h2>{item.name}</h2>
      <p>{item.stores?.name} · {labels[item.moderation_status]}</p>
      {item.brand && <p>Marca: {item.brand}</p>}
      {item.description && <p className="product-description">{item.description}</p>}
      {item.moderation_reason && <p>Motivo registrado: {item.moderation_reason}</p>}
      <ul className="catalog-grid">
        {item.product_images.map((image) => photos[image.storage_path] && (
          <li key={image.id}><img className="seller-photo" src={photos[image.storage_path]}
            alt={image.alt_text ?? item.name} width="240" height="170" /></li>
        ))}
      </ul>
      <ul>{item.product_variants.map((variant) => (
        <li key={variant.id}>{variant.name} · {money.format(variant.promotional_price ?? variant.price)}{!variant.active && " · Inativa"}</li>
      ))}</ul>
      <form className="commerce-form" onSubmit={review}>
        <label>Motivo da reprovação ou suspensão<input name="reason" maxLength={500} /></label>
        {item.moderation_status === "pending" && <>
          <button className="btn-primary" disabled={busy} value="approve">Aprovar</button>
          <button className="btn-primary" disabled={busy} value="reject">Reprovar</button>
        </>}
        {item.moderation_status === "approved" &&
          <button className="btn-primary" disabled={busy} value="suspend">Suspender</button>}
        {item.moderation_status === "suspended" &&
          <button className="btn-primary" disabled={busy} value="reject">Permitir reenvio</button>}
      </form>
      {message && <p role="alert">{message}</p>}
    </article>
  );
}

export default function AdminProducts() {
  const [status, setStatus] = useState("pending");
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);

  const reload = useCallback((message) => {
    setNotice(message);
    setVersion((current) => current + 1);
  }, []);

  useEffect(() => {
    let active = true;
    async function load() {
      setResult(null);
      setError(false);
      try {
        const { data, error } = await supabase.from("products")
          .select("id, name, description, brand, moderation_status, moderation_reason, stores(name), product_images(id, storage_path, alt_text), product_variants(id, name, price, promotional_price, active)")
          .eq("status", "active").eq("moderation_status", status)
          .order("created_at", { ascending: false }).order("id").range(page * 12, page * 12 + 12);
        if (error) throw error;
        const rows = data.slice(0, 12);
        const photos = await signPhotos(rows.flatMap((item) => item.product_images.map((image) => image.storage_path)));
        if (active) setResult({ rows, more: data.length > 12, photos });
      } catch {
        if (active) setError(true);
      }
    }
    load();
    return () => { active = false; };
  }, [status, page, version]);

  return (
    <>
      <h1>Moderação de produtos</h1>
      <div className="card commerce-form">
        <label>Situação<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(0); }}>
          {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
      </div>
      {notice && <p role="status">{notice}</p>}
      {error && <p role="alert">Não foi possível carregar os produtos.</p>}
      {!result && !error && <p role="status">Carregando produtos…</p>}
      {result?.rows.length === 0 && <p className="card empty-state">Nenhum produto nesta situação.</p>}
      <div className="commerce-stack">
        {result?.rows.map((item) => <ReviewItem key={item.id} item={item} photos={result.photos} reload={reload} />)}
      </div>
      <nav className="commerce-pagination" aria-label="Páginas de moderação">
        {page > 0 && <button className="btn-primary" onClick={() => setPage(page - 1)}>Anterior</button>}
        {result?.more && <button className="btn-primary" onClick={() => setPage(page + 1)}>Próxima</button>}
      </nav>
    </>
  );
}
