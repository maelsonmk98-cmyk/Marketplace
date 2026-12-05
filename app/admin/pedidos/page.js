import OrderRequests from "../../../components/OrderRequests";
import Link from "next/link";

export default function Page() {
  return <section className="container section commerce-page"><Link href="/">Início da Alcance</Link><h1>Pedidos e solicitações</h1><OrderRequests mode="admin" /></section>;
}
