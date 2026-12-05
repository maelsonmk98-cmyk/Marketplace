import Link from "next/link";
export const metadata = { title: "Meus pedidos | Alcance" };
export default function Page(){return <main className="container"><section className="section"><h1>Meus pedidos</h1><div className="card empty-state" style={{marginTop:20}}><p>O acompanhamento de compras estará disponível quando o sistema de pedidos for ativado.</p><Link href="/" className="btn-primary">Voltar ao marketplace</Link></div></section></main>;}
