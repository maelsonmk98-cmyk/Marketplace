"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { money } from "../../../lib/catalog";
import { updateCart } from "../../../lib/cart";
import { Truck, Store, ShoppingCart, MapPin, Image as ImageIcon } from "lucide-react";
import styles from "./produto.module.css";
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

  const price = variant?.promotional_price ?? variant?.price;
  const discounted = variant && Number(price) < Number(variant.price);
  const context = [conditions[product.condition], product.brand].filter(Boolean).join(" · ");

  return (
    <article className={styles.page}>
      <div className={styles.layout}>
        <header className={styles.heading}>
          {context && <p className={styles.meta}>{context}</p>}
          <h1>{product.name}</h1>
          <p className={styles.seller}>Vendido por <Link href={"/catalogo?q=" + encodeURIComponent(product.store_name)}>{product.store_name}</Link></p>
        </header>
        <div className={styles.gallery}>
          <div className={styles.stage}>
            {image ? <img src={photos[image.path]} alt={image.alt || product.name} width="640" height="560" /> :
              <div className={styles.empty}><ImageIcon size={36} aria-hidden="true" />Imagem indisponível</div>}
          </div>
          {gallery.length > 1 && <div className={styles.thumbs} aria-label="Fotos do produto">
            {gallery.map((photo,index)=><button type="button" key={photo.path} aria-pressed={photo.path===image?.path}
              aria-label={`Ver foto ${index+1}`} onClick={()=>setImagePath(photo.path)}>
              <img src={photos[photo.path]} alt="" width="56" height="56" /></button>)}
          </div>}
        </div>
        <div className={styles.purchase}>
          {variant && <div className={styles.pricing}>
            {discounted && <del>{money.format(variant.price)}</del>}
            <strong>{money.format(price)}</strong>
            {discounted && <small>Economize {money.format(variant.price-price)}</small>}
          </div>}
          {product.variants.length > 0 && <label className={styles.field}>Variação
            <select value={variantId} onChange={e=>{setVariantId(e.target.value);setImagePath("");setNotice(null);}}>
              {product.variants.map(item=><option key={item.id} value={item.id}>
                {[item.name,...Object.values(item.attributes || {}).filter(v=>typeof v==="string")].join(" · ")}{!item.available && " (indisponível)"}
              </option>)}
            </select>
          </label>}
          <div className={styles.fulfillment}>
            {product.delivery && <div><Truck aria-hidden="true"/><span>Entrega em Barra da Estiva</span></div>}
            {product.pickup && <div><MapPin aria-hidden="true"/><span>Retirada na loja{product.pickup_address && <small>{product.pickup_address}</small>}</span></div>}
          </div>
          <p className={variant?.available ? styles.available : styles.meta}>{product.temporarily_closed ? "Loja temporariamente fechada" : variant?.available ? "Disponível em estoque" : "Indisponível no momento"}</p>
          {variant?.available && <form className={styles.actions} onSubmit={add}>
            <label className={styles.quantity}>Quantidade<input type="number" name="quantity" required min="1" max="99" step="1" defaultValue="1" /></label>
            <button className={styles.buy} type="submit" value="direct">Comprar agora</button>
            <button className={styles.cart} type="submit" value="cart"><ShoppingCart size={18} aria-hidden="true"/>Adicionar ao carrinho</button>
            <small>A loja confirma o pedido antes do pagamento.</small>
          </form>}
          {notice && <p role={notice.error ? "alert" : "status"}>{notice.message} {!notice.error && <Link href="/carrinho">Ver carrinho</Link>}</p>}
          <div className={styles.favorite}><FavoriteButton productId={id}/></div>
        </div>
      </div>
      <section className={styles.details}>
        <h2>Detalhes do produto</h2>
        <dl>{[["Categoria",product.category_name],["Marca",product.brand],["Condição",conditions[product.condition]]].filter(([,v])=>v).map(([key,value])=><div key={key}><dt>{key}</dt><dd>{value}</dd></div>)}</dl>
        {product.description && <><h2>Descrição</h2><p>{product.description}</p></>}
        <Link className={styles.store} href={"/catalogo?q="+encodeURIComponent(product.store_name)}><Store size={18} aria-hidden="true"/>Ver produtos de {product.store_name}</Link>
      </section>
    </article>
  );
}
