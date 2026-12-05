"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money } from "../../../lib/catalog";
import { updateCart } from "../../../lib/cart";
import FavoriteButton from "../../../components/FavoriteButton";

const conditions = { new: "Novo", used: "Usado", refurbished: "Recondicionado" };

export default function ProductDetail({ product, photos }) {
  const router = useRouter();
  const id = product.id;
  const [variantId, setVariantId] = useState(product.variants.find((item) => item.available)?.id ?? product.variants[0]?.id ?? "");
  const [imagePath, setImagePath] = useState("");
  const [notice, setNotice] = useState(null);

  const variant = product.variants.find((item) => item.id === variantId);
  const gallery = product.images.filter((image) => photos[image.path] && (!image.variant_id || image.variant_id === variantId));
  const image = gallery.find((item) => item.path === imagePath) ?? gallery[0];

  function add(event) {
    event.preventDefault();
    const quantity = Number(new FormData(event.currentTarget).get("quantity"));
    if (event.nativeEvent.submitter?.value === "direct") {
      const params = new URLSearchParams({ product: id, variant: variant.id, quantity: String(quantity) });
      router.push("/checkout?" + params.toString());
      return;
    }
    try {
      updateCart(id, variant.id, quantity, true);
      setNotice({ message: "Produto adicionado ao carrinho." });
    } catch (error) {
      setNotice({ error: true, message: error instanceof DOMException ? "Não foi possível salvar o carrinho neste navegador." : error.message });
    }
  }

  return (
    <article className="card product-presentation">
      <div className="product-gallery">
        {image ? <img src={photos[image.path]} alt={image.alt || product.name} width="640" height="480" /> :
          <p className="catalog-placeholder">Imagem indisponível</p>}
        {gallery.length > 1 && (
          <div className="product-thumbnails" aria-label="Fotos do produto">
            {gallery.map((photo, index) => (
              <button type="button" key={photo.path} aria-pressed={photo.path === image?.path}
                aria-label={`Ver foto ${index + 1}`} onClick={() => setImagePath(photo.path)}>
                <img src={photos[photo.path]} alt="" width="60" height="48" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="commerce-stack">
        <p>{product.store_name} · {product.category_name}</p>
        <h1>{product.name}</h1>
        <p>{[product.brand, conditions[product.condition]].filter(Boolean).join(" · ")}</p>
        {product.variants.length > 0 && (
          <label>Variação <select value={variantId} onChange={(event) => { setVariantId(event.target.value); setImagePath(""); setNotice(null); }}>
            {product.variants.map((item) => (
              <option key={item.id} value={item.id}>
                {[item.name, ...Object.values(item.attributes).filter((value) => typeof value === "string")].join(" · ")}
                {!item.available && " (indisponível)"}
              </option>
            ))}
          </select></label>
        )}
        {variant && (
          <p>{variant.promotional_price && <><del>{money.format(variant.price)}</del>{" "}</>}
            <strong>{money.format(variant.promotional_price ?? variant.price)}</strong></p>
        )}
        <p>{product.temporarily_closed ? "Loja temporariamente fechada" : variant?.available ? "Disponível" : "Indisponível no momento"}</p>
        {(product.delivery || product.pickup) && <p>{[product.delivery && "Entrega local", product.pickup && "Retirada na loja"].filter(Boolean).join(" · ")}</p>}
        {product.pickup && product.pickup_address && <p><strong>Endereço de retirada</strong><br />{product.pickup_address}</p>}
        {variant?.available && (
          <form className="commerce-form" onSubmit={add}>
            <label>Quantidade<input type="number" name="quantity" required min="1" max="99" step="1" defaultValue="1" /></label>
            <button type="submit" className="btn-primary" value="direct">Comprar agora</button>
            <button type="submit" value="cart">Adicionar ao carrinho</button>
          </form>
        )}
        {notice && <p role={notice.error ? "alert" : "status"}>{notice.message} {!notice.error && <Link href="/carrinho">Ver carrinho</Link>}</p>}
        <FavoriteButton productId={id} />
        {product.description && <><h2>Descrição</h2><p className="product-description">{product.description}</p></>}
      </div>
    </article>
  );
}
