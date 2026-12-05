import { getProduct } from "../../lib/catalog";
import Link from "next/link";
import CheckoutReview from "./review";

export const metadata = { title: "Revisar compra | Alcance", robots: { index: false, follow: false } };

export default async function CheckoutPage({ searchParams }) {
  const { product, variant, quantity } = await searchParams;
  let direct = null;
  if (product !== undefined || variant !== undefined || quantity !== undefined) {
    const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
    if (![product, variant].every(id => typeof id === "string" && uuid.test(id)) ||
        typeof quantity !== "string" || !/^[1-9][0-9]?$/.test(quantity)) {
      return <p className="container section">Compra inválida. <Link href="/catalogo">Voltar ao catálogo</Link></p>;
    }
    const item = await getProduct(product);
    const option = item?.variants.find(v => v.id === variant && v.available);
    if (!option) return <p className="container section">Esta opção está indisponível. <Link href="/catalogo">Voltar ao catálogo</Link></p>;
    direct = { line: {productId: product, variantId: variant, quantity: Number(quantity)}, name: item.name, option: option.name, pickup: item.pickup, delivery: item.delivery };
  }
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href={direct ? "/produto/" + direct.line.productId : "/carrinho"}>{direct ? "← Voltar ao produto" : "← Voltar ao carrinho"}</Link>
      <h1>Revisar compra</h1>
      {direct && <p>{direct.line.quantity} × {direct.name} · {direct.option}</p>}
      <CheckoutReview direct={direct} />
    </main>
  );
}
