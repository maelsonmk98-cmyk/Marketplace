import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getProduct, signPhotos } from "../../../lib/catalog";
import ProductDetail from "./product";

const loadProduct = cache(getProduct);
const isProductId = (value) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

export async function generateMetadata({ params }) {
  const { id } = await params;
  if (!isProductId(id)) return { title: "Produto indisponível | Alcance" };
  try {
    const product = await loadProduct(id);
    if (product) return { title: `${product.name} | Alcance`, description: product.description?.slice(0, 155) };
  } catch {
    return { title: "Produto | Alcance" };
  }
  return { title: "Produto indisponível | Alcance" };
}

export default async function ProductPage({ params }) {
  const { id } = await params;
  if (!isProductId(id)) notFound();
  let product;
  let photos;
  let unavailable = false;
  try {
    product = await loadProduct(id);
    if (product) photos = await signPhotos(product.images.map((image) => image.path));
  } catch {
    unavailable = true;
  }
  if (!product && !unavailable) notFound();
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/catalogo">← Voltar ao catálogo</Link>
      {unavailable ? <p role="alert">Não foi possível carregar o produto. Tente novamente.</p> :
        <ProductDetail product={product} photos={photos} />}
    </main>
  );
}
