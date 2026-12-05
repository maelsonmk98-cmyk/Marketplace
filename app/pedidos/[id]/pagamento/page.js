import Link from "next/link";
import OrderRequests from "../../../../components/OrderRequests";

export default async function PaymentPage({params}) {
  const {id} = await params;
  return <main className="container section commerce-page"><Link href="/pedidos">← Meus pedidos</Link>
    <h1>Pagamento</h1><OrderRequests mode="buyer" paymentId={id} testCheckout={process.env.VERCEL_ENV === "preview" && Boolean(process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN)}/></main>;
}
