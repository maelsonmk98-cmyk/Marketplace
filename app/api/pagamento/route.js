import { createClient } from "@supabase/supabase-js";

export async function POST(request) {
  const token = process.env.MERCADO_PAGO_TEST_ACCESS_TOKEN;
  if (process.env.VERCEL_ENV !== "preview" || !token) return new Response(null, {status:404});
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return new Response(null, {status:401});
  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: {headers: {Authorization: authorization}},
    auth: {persistSession:false, autoRefreshToken:false}
  });
  const {data:{user}} = await db.auth.getUser(authorization.slice(7));
  if (!user) return new Response(null, {status:401});
  const input = await request.json().catch(() => null);
  if (!/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(input?.id)) return new Response(null,{status:400});
  const {data:order,error} = await db.from("order_requests")
    .select("id,status,subtotal,buyer_fee,delivery_fee,store_name")
    .eq("id",input.id).eq("buyer_id",user.id).maybeSingle();
  if (error) return new Response(null,{status:503});
  if (order?.status !== "accepted") return new Response(null,{status:409});
  const cents = [order.subtotal,order.buyer_fee,order.delivery_fee]
    .reduce((sum,value) => sum + Math.round(Number(value)*100),0);
  if (!Number.isSafeInteger(cents) || cents <= 0) return new Response(null,{status:409});
  const total = (cents/100).toFixed(2);
  const response = await fetch("https://api.mercadopago.com/v1/orders", {
    method:"POST",
    headers: {"Content-Type":"application/json", Authorization:"Bearer " + token, "X-Idempotency-Key":order.id},
    body:JSON.stringify({type:"online", processing_mode:"manual", external_reference:order.id,
      total_amount:total, items:[{title:"Pedido em " + order.store_name, quantity:1, unit_price:total}]})
  });
  if (!response.ok) return new Response(null,{status:502});
  const payment = await response.json();
  const url = URL.canParse(payment.checkout_url) && new URL(payment.checkout_url);
  if (!payment.id?.startsWith("ORDTST") || url?.origin !== "https://www.mercadopago.com.br") return new Response(null,{status:502});
  return Response.json({url:url.href},{headers:{"Cache-Control":"no-store"}});
}
