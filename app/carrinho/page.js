import Link from "next/link";
import Cart from "./cart";

export const metadata = { title: "Meu carrinho | Alcance" };

export default function CartPage() {
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Meu carrinho</h1>
      <Cart />
    </main>
  );
}
