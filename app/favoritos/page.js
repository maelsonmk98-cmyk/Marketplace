"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useBuyer } from "../../lib/buyer";
import { getProduct, signPhotos } from "../../lib/catalog";
import { ProductGrid } from "../../components/Catalog";
import { supabase } from "../../lib/supabase";

const size = 24;

export default function FavoritesPage() {
  const user = useBuyer();
  const [page, setPage] = useState(0);
  const [result, setResult] = useState(null);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;
    setResult(null);
    setMessage("");
    async function load() {
      try {
        const { data, error } = await supabase.from("buyer_favorites").select("product_id")
          .order("created_at", { ascending: false }).order("product_id").range(page * size, page * size + size);
        if (error) throw error;
        const rows = await Promise.all(data.slice(0, size).map(async ({ product_id }) => {
          const product = await getProduct(product_id);
          const variant = product?.variants.find((row) => row.available) ?? product?.variants[0];
          if (!product || !variant) return { id: product_id };
          return {
            id: product.id, name: product.name, store_name: product.store_name,
            price: variant.promotional_price ?? variant.price, original_price: variant.price,
            available: variant.available, storage_path: product.images.find((image) => !image.variant_id)?.path,
          };
        }));
        const photos = await signPhotos(rows.map((row) => row.storage_path));
        if (active) setResult({ userId: user.id, rows, photos, more: data.length > size });
      } catch {
        if (active) setMessage("Não foi possível carregar seus favoritos.");
      }
    }
    load();
    return () => { active = false; };
  }, [user, page, version]);

  async function remove(id) {
    setMessage("");
    const { error } = await supabase.from("buyer_favorites").delete().eq("product_id", id);
    if (error) setMessage("Não foi possível remover dos favoritos.");
    else setVersion((current) => current + 1);
  }

  const current = result?.userId === user?.id && result;
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Meus favoritos</h1>
      {user === null && <Link href="/login" className="btn-primary">Entrar para ver favoritos</Link>}
      {message && <p role="alert">{message}</p>}
      {(user === undefined || (user && !current && !message)) && <p role="status">Carregando…</p>}
      {current?.rows.length === 0 && <p className="card empty-state">Nenhum favorito nesta página.</p>}
      {current && (
        <>
          <div className="commerce-stack">{current.rows.map((item) => (
            <article className="card catalog-card-text" key={item.id}>
              {item.name ? <ProductGrid products={[item]} photos={current.photos} /> : <p>Produto indisponível.</p>}
              <div><button type="button" className="btn-primary" onClick={() => remove(item.id)}>Remover dos favoritos</button></div>
            </article>
          ))}</div>
          <nav className="commerce-pagination" aria-label="Páginas dos favoritos">
            {page > 0 && <button className="btn-primary" onClick={() => setPage(page - 1)}>Anterior</button>}
            {current.more && <button className="btn-primary" onClick={() => setPage(page + 1)}>Próxima</button>}
          </nav>
        </>
      )}
    </main>
  );
}
