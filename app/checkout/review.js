"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../../lib/buyer";
import { money } from "../../lib/catalog";
import { useCart } from "../../lib/cart";
import { supabase } from "../../lib/supabase";

export default function CheckoutReview() {
  const user = useBuyer();
  const cart = useCart();
  const [method, setMethod] = useState("pickup");
  const [addressId, setAddressId] = useState("");
  const [addresses, setAddresses] = useState(null);
  const [addressError, setAddressError] = useState(false);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const key = JSON.stringify([user?.id, method, addressId, cart]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    async function load() {
      const { data, error } = await supabase.from("buyer_addresses")
        .select("id, label, street, street_number, neighborhood").order("created_at", { ascending: false });
      if (!active) return;
      setAddressError(Boolean(error));
      if (!error) setAddresses({ userId: user.id, rows: data });
    }
    load();
    return () => { active = false; };
  }, [user]);

  async function quote(event) {
    event.preventDefault();
    setMessage("");
    setResult(null);
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc("checkout_quote", {
        p_items: cart.map((item) => ({ variant_id: item.variantId, quantity: item.quantity })),
        p_method: method, p_address: method === "delivery" ? addressId : null,
      });
      if (error) throw error;
      setResult({ key, quote: data });
    } catch (error) {
      setMessage(error.code === "P0001" ? error.message : "Não foi possível consultar o total da compra.");
    } finally {
      setBusy(false);
    }
  }

  if (user === undefined) return <p role="status">Verificando sua conta…</p>;
  if (!cart.length) return <p className="card empty-state">Seu carrinho está vazio. <Link href="/catalogo">Explorar o catálogo</Link></p>;
  if (!user) return <Link className="btn-primary" href="/login">Entrar para revisar a compra</Link>;
  const availableAddresses = addresses?.userId === user.id ? addresses.rows : [];
  const current = result?.key === key ? result.quote : null;
  return (
    <>
      <form className="card commerce-form" onSubmit={quote}>
        <label>Como deseja receber?
          <select value={method} onChange={(event) => { setMethod(event.target.value); setMessage(""); }}>
            <option value="pickup">Retirar na loja</option>
            <option value="delivery">Receber em Barra da Estiva</option>
          </select>
        </label>
        {method === "delivery" && <label>Endereço de entrega
          <select required value={addressId} onChange={(event) => { setAddressId(event.target.value); setMessage(""); }}>
            <option value="">Selecione</option>
            {availableAddresses.map((address) => (
              <option key={address.id} value={address.id}>{address.label} · {address.street}, {address.street_number} · {address.neighborhood}</option>
            ))}
          </select>
        </label>}
        <button className="btn-primary" disabled={busy || (method === "delivery" && !addressId)}>Calcular total</button>
      </form>
      {method === "delivery" && <Link href="/enderecos">Gerenciar endereços</Link>}
      {method === "delivery" && addressError && <p role="alert">Não foi possível carregar seus endereços.</p>}
      {message && <p role="alert">{message}</p>}
      {current && (
        <section className="card catalog-card-text" aria-label="Resumo da compra">
          <h2>Total estimado</h2>
          <ul>{current.items.map((item) => (
            <li key={item.id}>{item.quantity} × {item.product_name} · {item.variant_name} · {item.store_name} · {money.format(item.unit_price)} por unidade
              {item.pickup_address && <p>Retirada em {item.pickup_address}</p>}
            </li>
          ))}</ul>
          <dl className="checkout-totals">
            <dt>Subtotal</dt><dd>{money.format(current.subtotal)}</dd>
            <dt>Taxa da plataforma</dt><dd>{money.format(current.buyer_fee)}</dd>
            <dt>{method === "delivery" ? "Entrega" : "Retirada"}</dt><dd>{money.format(current.delivery_fee)}</dd>
            <dt>Total</dt><dd><strong>{money.format(current.total)}</strong></dd>
          </dl>
          <p>Prévia calculada com os preços e o estoque atuais. Os pagamentos ainda estão indisponíveis.</p>
        </section>
      )}
    </>
  );
}
