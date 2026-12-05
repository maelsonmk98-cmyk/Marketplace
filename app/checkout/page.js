import Link from "next/link";
import CheckoutReview from "./review";

export const metadata = { title: "Revisar compra | Alcance", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/carrinho">← Voltar ao carrinho</Link>
      <h1>Revisar compra</h1>
      <CheckoutReview />
    </main>
  );
}
