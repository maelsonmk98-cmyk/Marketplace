"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

export default function MarketplaceFees() {
  const [settings, setSettings] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("marketplace_fees").select("*").single();
      if (!active) return;
      if (error) setNotice({ error: true, message: "Não foi possível consultar as taxas." });
      else setSettings(data);
    }
    load();
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setNotice(null);
    try {
      const { data, error } = await supabase.from("marketplace_fees").update({
        commission_enabled: form.has("commissionEnabled"),
        commission_bps: Math.round(Number(form.get("commissionRate")) * 100),
        buyer_fee_bps: Math.round(Number(form.get("buyerFee")) * 100),
        delivery_fee_cents: Math.round(Number(form.get("deliveryFee")) * 100),
      }).eq("id", settings.id).eq("updated_at", settings.updated_at).select("*").single();
      if (error) throw error;
      setSettings(data);
      setNotice({ message: "Taxas salvas." });
    } catch {
      setNotice({ error: true, message: "Não foi possível salvar. Atualize a página e verifique se as taxas já foram alteradas." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <h1>Taxas do marketplace</h1>
      <p>Os valores são usados na prévia de compra. A retirada na loja é gratuita.</p>
      {notice && <p role={notice.error ? "alert" : "status"}>{notice.message}</p>}
      {!settings && !notice && <p role="status">Carregando taxas…</p>}
      {settings && (
        <form className="commerce-form card" onSubmit={save} key={settings.updated_at}>
          <fieldset>
            <legend>Comissão da Alcance</legend>
            <label><input type="checkbox" name="commissionEnabled" defaultChecked={settings.commission_enabled} /> Ativar comissão sobre os produtos</label>
            <label>Percentual da comissão (%)<input type="number" name="commissionRate" min="0" max="100" step="0.01" required defaultValue={settings.commission_bps / 100} /></label>
            <p>Com a comissão desativada, a taxa da loja é zero. Alterações valem para novas solicitações. A entrega fica fora do cálculo.</p>
          </fieldset>
          <label>Taxa do comprador (%)<input type="number" name="buyerFee" min="0" max="100" step="0.01" required defaultValue={settings.buyer_fee_bps / 100} /></label>
          <label>Taxa de entrega (R$)<input type="number" name="deliveryFee" min="0" max="1000" step="0.01" required defaultValue={settings.delivery_fee_cents / 100} /></label>
          <button className="btn-primary" disabled={busy}>Salvar taxas</button>
        </form>
      )}
    </>
  );
}
