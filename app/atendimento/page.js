import Link from "next/link";
import SupportDesk from "../../components/SupportDesk";

export const metadata = { title: "Central de atendimento | Alcance" };

export default function SupportPage() {
  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Central de atendimento</h1>
      <p>Abra um chamado e acompanhe as respostas por aqui.</p>
      <SupportDesk />
    </main>
  );
}
