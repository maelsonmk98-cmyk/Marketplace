import Link from "next/link";
export const metadata = { title: "Meus favoritos | Alcance" };
export default function Page(){return <main className="container"><section className="section"><h1>Meus favoritos</h1><div className="card empty-state" style={{marginTop:20}}><p>Você poderá salvar produtos quando o catálogo estiver disponível.</p><Link href="/" className="btn-primary">Voltar ao marketplace</Link></div></section></main>;}
