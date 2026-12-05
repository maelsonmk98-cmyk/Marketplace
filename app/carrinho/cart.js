"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { getProduct, money } from "../../lib/catalog";
import { updateCart, useCart } from "../../lib/cart";

export default function Cart() {
  const items = useCart();
  const productsKey = JSON.stringify([...new Set(items.map((item) => item.productId))].sort());
  const [loaded, setLoaded] = useState(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const ids = JSON.parse(productsKey);
      const products = await Promise.allSettled(ids.map(getProduct));
      if (active) setLoaded({
        key: productsKey,
        rows: Object.fromEntries(products.map((result, index) => [ids[index],
          result.status === "fulfilled" ? { product: result.value } : { error: true }])),
      });
    }
    load();
    return () => { active = false; };
  }, [productsKey]);

  function change(item, quantity) {
    try {
      updateCart(item.productId, item.variantId, quantity);
      setNotice("");
    } catch {
      setNotice("Não foi possível atualizar o carrinho neste navegador.");
    }
  }

  if (!items.length) return (
    <div className="card empty-state"><h2>Seu carrinho está vazio</h2><Link className="btn-primary" href="/catalogo">Explorar catálogo</Link></div>
  );
  if (loaded?.key !== productsKey) return <p role="status">Atualizando preços e disponibilidade…</p>;
  let cents = 0;
  let incomplete = false;

  const rows = items.map((item) => {
    const { product, error } = loaded.rows[item.productId];
    const variant = product?.variants.find((row) => row.id === item.variantId);
    const price = variant && (variant.promotional_price ?? variant.price);
    if (variant?.available) cents += Math.round(price * 100) * item.quantity;
    else incomplete = true;

    return (
      <li className="card catalog-card-text" key={item.variantId}>
        <h2>{product ? <Link href={`/produto/${item.productId}`}>{product.name}</Link> : "Produto indisponível"}</h2>
        {variant && <p>{variant.name} · {money.format(price)} por unidade</p>}
        {!variant?.available && <p>{error ? "Falha ao consultar o produto. Atualize a página." : "Este item está indisponível."}</p>}
        <form className="commerce-form" onSubmit={(event) => {
          event.preventDefault();
          change(item, Number(new FormData(event.currentTarget).get("quantity")));
        }}>
          <label>Quantidade<input key={item.quantity} required min="1" max="99" step="1" name="quantity" type="number" defaultValue={item.quantity} /></label>
          <button className="btn-primary">Atualizar</button>
          <button type="button" className="btn-primary" onClick={() => change(item, 0)}>Remover</button>
        </form>
      </li>
    );
  });

  return (
    <>
      <ul className="commerce-stack cart-items">{rows}</ul>
      <p><strong>Subtotal dos itens disponíveis {money.format(cents / 100)}</strong></p>
      {incomplete && <p>Alguns itens do carrinho estão indisponíveis e ficaram fora do subtotal.</p>}
      {!incomplete && <div className="commerce-actions"><Link href="/checkout" className="btn-primary">Revisar compra</Link></div>}
      {notice && <p role="alert">{notice}</p>}
      <Link className="commerce-back" href="/catalogo">Continuar comprando</Link>
    </>
  );
}
