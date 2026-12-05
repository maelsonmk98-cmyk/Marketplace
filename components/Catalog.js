"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ShoppingBag, Store } from "lucide-react";
import { money, searchCatalog, signPhotos } from "../lib/catalog";
import { supabase } from "../lib/supabase";

export function ProductGrid({ products, photos }) {
  return (
    <ul className="catalog-grid">
      {products.map((product) => (
        <li key={product.id}>
          <Link className="card catalog-card" href={`/produto/${product.id}`}>
            {photos[product.storage_path] ? (
              <img src={photos[product.storage_path]} alt="" loading="lazy" width="300" height="240" />
            ) : (
              <div className="catalog-placeholder"><ShoppingBag aria-hidden="true" /></div>
            )}
            <div className="catalog-card-text">
              <span>{product.store_name}</span>
              <strong>{product.name}</strong>
              {product.original_price > product.price && <del>{money.format(product.original_price)}</del>}
              <b>{money.format(product.price)}</b>
              {!product.available && <small>Indisponível no momento</small>}
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function HomeCatalog() {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [newest, offers, shops] = await Promise.all([
          searchCatalog(), searchCatalog({ p_offers: true }), supabase.rpc("catalog_store_list"),
        ]);
        if (shops.error) throw shops.error;
        const recent = newest.slice(0, 8);
        const discounted = offers.slice(0, 8);
        const photos = await signPhotos([...recent, ...discounted].map((item) => item.storage_path));
        if (active) setResult({ recent, discounted, shops: shops.data, photos });
      } catch {
        if (active) setError(true);
      }
    }
    load();
    return () => { active = false; };
  }, []);

  const sections = [
    { id: "ofertas", title: "Ofertas da cidade", items: result?.discounted, empty: "Nenhuma oferta disponível agora." },
    { id: "lojas", title: "Lojas da cidade", items: result?.shops, empty: "As lojas aparecerão aqui após a aprovação." },
    { id: "novidades", title: "Novidades", items: result?.recent, empty: "Os produtos aparecerão aqui assim que forem publicados." },
  ];

  return sections.map(({ id, title, items, empty }) => (
    <section key={id} id={id} className="section">
      <h2>{title}</h2>
      {error && <p role="alert">Não foi possível carregar esta seção.</p>}
      {!result && !error && <p role="status">Carregando…</p>}
      {items?.length === 0 && <p className="card empty-state">{empty}</p>}
      {items?.length > 0 && (id === "lojas" ? (
        <ul className="catalog-grid">
          {items.map((shop) => (
            <li className="card catalog-card-text" key={shop.id}>
              <Store aria-hidden="true" />
              <strong>{shop.name}</strong>
              {shop.description && <p>{shop.description}</p>}
              {shop.temporarily_closed && <small>Temporariamente fechada</small>}
              <Link href={`/catalogo?q=${encodeURIComponent(shop.name)}`}>Buscar produtos da loja</Link>
            </li>
          ))}
        </ul>
      ) : <ProductGrid products={items} photos={result.photos} />)}
    </section>
  ));
}
