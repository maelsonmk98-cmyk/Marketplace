import Link from "next/link";
export const metadata = { title: "Meus endereços | Alcance" };
export default function Page(){return <main className="container"><section className="section"><h1>Meus endereços</h1><div className="card empty-state" style={{marginTop:20}}><p>O cadastro de endereços será integrado ao sistema de entrega.</p><Link href="/" className="btn-primary">Voltar ao marketplace</Link></div></section></main>;}
