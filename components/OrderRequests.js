"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../lib/buyer";
import { money } from "../lib/catalog";
import { supabase } from "../lib/supabase";

// Piloto autorizado no site principal para uma única solicitação.
const testOrderId = "a864e9aa-c362-4a5f-ba35-4e0388624bf8";

const labels = {pending:"Aguardando a loja", accepted:"Aceita · aguardando pagamento", declined:"Recusada pela loja", cancelled:"Cancelada pelo cliente"};

export default function OrderRequests({ mode, paymentId }) {
  const user = useBuyer();
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [version, setVersion] = useState(0);
  const [page, setPage] = useState(0);
  useEffect(() => {
    if (!user) return;
    let active = true;
    let running = false;
    async function load() {
      if (running) return;
      running = true;
      try {
        let query = supabase.from("order_requests").select("*");
        if (mode === "buyer") query = query.eq("buyer_id",user.id);
        if (mode === "seller") {
          const store = await supabase.from("stores").select("id").eq("seller_id",user.id).maybeSingle();
          if (store.error) throw store.error;
          if (!store.data) { if(active) setResult({owner:user.id,rows:[]}); return; }
          query = query.eq("store_id",store.data.id);
        }
        if (paymentId) query = query.eq("id",paymentId);
        const {data,error} = await query.order("created_at",{ascending:false}).order("id").range(page*20,page*20+20);
        if (error) throw error;
        if (active) setResult({owner:user.id,rows:data});
      } catch {
        if (active) setError("Não foi possível atualizar as solicitações.");
      } finally { running = false; }
    }
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); },20000);
    return () => { active=false; clearInterval(timer); };
  },[user,mode,paymentId,page,version]);

  async function openTestCheckout() {
    setBusy(true);
    setError("");
    try {
      const loginMessage = "Entre novamente na Alcance com a conta que fez este pedido para continuar.";
      const requestCheckout = session => {
        if (!session?.access_token || session.user.id !== user?.id) throw new Error(loginMessage);
        return supabase.functions.invoke("repasse", {
          headers: { Authorization: "Bearer " + session.access_token },
          body: { action: "checkout", id: testOrderId }
        });
      };
      const current = await supabase.auth.getSession();
      let { data, error } = await requestCheckout(current.data.session);
      if (error?.context?.status === 401) {
        const refreshed = await supabase.auth.refreshSession();
        if (refreshed.error) throw new Error(loginMessage);
        ({ data, error } = await requestCheckout(refreshed.data.session));
        if (error?.context?.status === 401) throw new Error(loginMessage);
      }
      if (error) {
        const detail = await error.context?.json?.().catch(() => null);
        throw new Error(detail?.error || "Não foi possível abrir o pagamento de teste.");
      }
      const url = new URL(data.url);
      if (url.origin !== "https://www.mercadopago.com.br" || url.pathname !== "/checkout/v1/redirect" ||
          !url.searchParams.get("pref_id")?.startsWith("3907296748-")) {
        throw new Error("Não foi possível confirmar o checkout de teste da RM.");
      }
      window.location.assign(url.href);
    } catch (error) {
      setError(error.message || "Não foi possível abrir o pagamento de teste.");
    } finally {
      setBusy(false);
    }
  }

  async function decide(id,action,reason=null) {
    setBusy(true);
    setError("");
    try {
      const {error} = await supabase.rpc("decide_request",{p_id:id,p_action:action,p_reason:reason});
      if(error) throw error;
    } catch(e) { setError(e.code==="P0001" ? e.message : "Não foi possível concluir. Atualize e tente novamente."); }
    finally { setBusy(false); setVersion(v=>v+1); }
  }

  if(user===null) return <Link href="/login">Entrar para consultar solicitações</Link>;
  const rows = user && result?.owner===user.id ? result.rows : null;
  return <>
    {error && <p role="alert">{error}</p>}
    {!rows && !error && <p role="status">Carregando…</p>}
    {rows?.length===0 && <p className="card empty-state">{paymentId ? "Solicitação indisponível." : "Nenhuma solicitação nesta página."}</p>}
    <div className="commerce-stack">{rows?.slice(0,20).map(r=><article className="card catalog-card-text" key={r.id}>
      <h2>{r.store_name}</h2>
      <p>Solicitação {r.id.slice(0,8)} · {new Date(r.created_at).toLocaleString("pt-BR",{timeZone:"America/Bahia"})}</p>
      <strong>{labels[r.status]}</strong>
      {r.decided_at && <small>Atualizada em {new Date(r.decided_at).toLocaleString("pt-BR",{timeZone:"America/Bahia"})}</small>}
      {r.reason && <p>Motivo: {r.reason}</p>}
      <ul>{r.items.map(i=><li key={i.id}>{i.quantity} × {i.product_name} · {i.variant_name} · {money.format(i.unit_price)} por unidade</li>)}</ul>
      <p>{r.method==="pickup" ? "Retirada na loja" : "Entrega local"} · {r.method==="pickup" ? r.items[0]?.pickup_address : [r.delivery_address?.recipient,r.delivery_address?.street,r.delivery_address?.street_number,r.delivery_address?.complement,r.delivery_address?.neighborhood,r.delivery_address?.postal_code].filter(Boolean).join(", ")}</p>
      <p>Subtotal {money.format(mode === "buyer" ? Number(r.subtotal) + Number(r.buyer_fee) : r.subtotal)}{mode !== "buyer" && <> · Taxa {money.format(r.buyer_fee)}</>} · Entrega {money.format(r.delivery_fee)}</p>
      <strong>Total {money.format(Number(r.subtotal)+Number(r.buyer_fee)+Number(r.delivery_fee))}</strong>
      {mode!=="buyer" && <p>Comissão da Alcance ({Number(r.commission_bps || 0) / 100}%): {money.format(r.commission_amount || 0)}</p>}
      {mode==="seller" && r.status==="pending" && <form className="commerce-form" onSubmit={e=>{
        e.preventDefault();
        decide(r.id,e.nativeEvent.submitter.value,new FormData(e.currentTarget).get("reason"));
      }}>
        <label>Motivo da recusa (opcional)<input name="reason" maxLength={500}/></label>
        <button className="btn-primary" disabled={busy} value="accepted">Aceitar solicitação</button>
        <button disabled={busy} value="declined">Recusar solicitação</button>
      </form>}
      {mode==="buyer" && r.status==="accepted" && (r.id===testOrderId && r.buyer_id===user.id
        ? <button className="btn-primary" disabled={busy} onClick={openTestCheckout}>Pagar no Mercado Pago (teste)</button>
        : paymentId
        ? <p>A loja aceitou sua solicitação. O pagamento online ainda está indisponível.</p>
        : <Link className="btn-primary" href={`/pedidos/${r.id}/pagamento`}>Ver etapa de pagamento</Link>)}
      {paymentId && r.status!=="accepted" && <p>Pagamento indisponível para esta solicitação.</p>}
      {mode==="buyer" && ["accepted","pending"].includes(r.status) && <div><button disabled={busy} onClick={()=>{if(window.confirm("Cancelar esta solicitação?")) decide(r.id,"cancelled");}}>Cancelar solicitação</button></div>}
    </article>)}</div>
    {page>0 && <button onClick={()=>setPage(page-1)}>Anterior</button>}
    {rows?.length>20 && <button onClick={()=>setPage(page+1)}>Próxima</button>}
  </>;
}
