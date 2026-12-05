import Link from "next/link";
import { ShoppingCart } from "lucide-react";
export const metadata = { title: "Meu carrinho | Alcance" };
export default function CartPage() {
 return <main className="container"><section className="section"><h1>Meu carrinho</h1><div className="card empty-state" style={{marginTop:20}}><ShoppingCart size={48}/><h2>Seu carrinho está vazio</h2><p>Os produtos poderão ser adicionados quando o catálogo estiver disponível.</p><Link className="btn-primary" href="/">Voltar ao marketplace</Link></div></section></main>;
}
