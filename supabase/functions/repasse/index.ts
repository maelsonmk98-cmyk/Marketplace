import { createClient } from "npm:@supabase/supabase-js@2";
const project = Deno.env.get("SUPABASE_URL")!;
const callback = project + "/functions/v1/repasse/callback";
const db = createClient(project,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false}});
const cors = {"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization,apikey,content-type,x-client-info","Cache-Control":"no-store"};
const reply = (data:unknown,status=200)=>Response.json(data,{status,headers:cors});

// Seller listed under Marketplace Alcance > Contas de teste > Vendedor.
const previewSellerId = "3907296748";
const pilotStore = "eddbe77c-8f18-4b36-8930-1aaa2d882ef8";
const pilotOrder = "a864e9aa-c362-4a5f-ba35-4e0388624bf8";
// This preference was created before the seller credential was corrected.
const legacyPreference = "3907296748-0266434d-7825-4159-9e77-dc3aa2177221";
function isPreviewCredential(token: {access_token?: string; user_id?: string | number; live_mode?: boolean}) {
  return token.access_token?.startsWith("APP_USR-") && String(token.user_id) === previewSellerId;
}

Deno.serve(async req=>{
 try {
  if(req.method==="OPTIONS") return new Response(null,{headers:cors});
  const url=new URL(req.url);
  const id=Deno.env.get("MP_CLIENT_ID"), secret=Deno.env.get("MP_CLIENT_SECRET");
  if(!id || !secret) return reply({error:"Conexão com o Mercado Pago em configuração."},503);
  if(url.pathname.endsWith("/callback") && req.method==="GET"){
   const state=url.searchParams.get("state"), code=url.searchParams.get("code");
   if(!state || !code) return reply({error:"Autorização inválida ou cancelada."},400);
   const back=new URL("https://marketplace-git-repasse-maelson.vercel.app/vendedor/financeiro");
   back.hash=new URLSearchParams({state,code}).toString();
   return new Response(null,{status:302,headers:{Location:back.href,"Cache-Control":"no-store","Referrer-Policy":"no-referrer"}});
  }
  if(req.method!=="POST") return reply({},405);
  const {data:{user}}=await db.auth.getUser((req.headers.get("Authorization")||"").replace(/^Bearer /,""));
  if(!user) return reply({},401);
  const body=await req.json();
  if(body.action==="finish"){
   const {state,code}=body;
   const {data:attempt}=await db.from("mp_auth_attempts").delete().eq("state",state).eq("seller_id",user.id)
     .gt("created_at",new Date(Date.now()-600000).toISOString()).select().maybeSingle();
   if(!attempt || attempt.store_id!==pilotStore) return reply({error:"Autorização expirada."},400);
   const exchange=await fetch("https://api.mercadopago.com/oauth/token",{method:"POST",headers:{"Content-Type":"application/json"},
    body:JSON.stringify({client_id:id,client_secret:secret,code,grant_type:"authorization_code",redirect_uri:callback,test_token:false})});
   if(!exchange.ok) return reply({error:"O Mercado Pago recusou a autorização."},400);
   const token=await exchange.json();
   if (!token.access_token?.startsWith("APP_USR-")) return reply({error:"O Mercado Pago não retornou a credencial esperada da conta vendedora de teste."},409);
   const profileResponse=await fetch("https://api.mercadopago.com/users/me",{
     headers:{Authorization:"Bearer "+token.access_token},cache:"no-store"
   });
   if (!profileResponse.ok) return reply({error:"Não foi possível verificar a conta vendedora."},502);
   const profile=await profileResponse.json();
   if (String(profile.id)!==previewSellerId || !profile.tags?.includes("test_user") ||
       profile.site_id!=="MLB" || (token.user_id != null && String(token.user_id)!==previewSellerId)) {
     return reply({error:"Autorize com a conta vendedora de teste da RM, de final 6748."},409);
   }
   token.user_id=previewSellerId;
   const {error}=await db.rpc("save_mp_store_account",{p_store:attempt.store_id,p_seller:attempt.seller_id,p_merchant:String(token.user_id),p_token:JSON.stringify(token)});
   if(error) return reply({error:"Não foi possível vincular a conta."},409);
   return reply({connected:true});
  }
  if(body.action==="connect" || body.action==="status"){
   const {data:shop}=await db.from("stores").select("id").eq("seller_id",user.id).maybeSingle();
   if(shop?.id!==pilotStore) return reply({},403);
   if(body.action==="status"){
     const {data:account,error}=await db.rpc("read_mp_store_token",{p_store:shop.id});
     if(error) throw error;
     return reply({connected:Boolean(account && isPreviewCredential(JSON.parse(account)))});
   }
   const {data,error}=await db.from("mp_auth_attempts").insert({store_id:shop.id,seller_id:user.id}).select("state").single();
   if(error) throw error;
   const auth=new URL("https://auth.mercadopago.com.br/authorization");
   auth.search=new URLSearchParams({client_id:id,response_type:"code",platform_id:"mp",state:data.state,redirect_uri:callback}).toString();
   return reply({url:auth.href});
  }
  if(body.action!=="checkout") return reply({},400);
  const buyerDb=createClient(project,Deno.env.get("SUPABASE_ANON_KEY")!,{global:{headers:{Authorization:req.headers.get("Authorization")!}}});
  const {data:order}=await buyerDb.from("order_requests").select("id,store_id,status,store_name,subtotal,commission_amount,delivery_fee,buyer_fee")
    .eq("buyer_id",user.id).eq("id",body.id).maybeSingle();
  if(order?.id!==pilotOrder || order.store_id!==pilotStore) return reply({},403);
  if(order.status!=="accepted") return reply({error:"A loja precisa aceitar o pedido."},409);
  const {data:stored}=await db.rpc("read_mp_store_token",{p_store:order.store_id});
  if(!stored) return reply({error:"A loja precisa vincular a conta de teste do Mercado Pago."},409);
  const token=JSON.parse(stored);
  if(!isPreviewCredential(token)) return reply({error:"A loja RM precisa autorizar novamente sua conta de teste no painel de recebimentos."},409);
  const cents=(v:number)=>Math.round(Number(v)*100);
  const fee=cents(order.commission_amount)+cents(order.delivery_fee)+cents(order.buyer_fee);
  const total=cents(order.subtotal)+cents(order.delivery_fee)+cents(order.buyer_fee);
  if(!Number.isSafeInteger(total)|| !Number.isSafeInteger(fee)||fee<0||fee>=total) return reply({error:"Revise as taxas do pedido."},409);
  const cached = () => db.from("mp_test_checkouts").select("checkout_url,merchant,preference_id")
    .eq("order_id", order.id).maybeSingle();
  // When simulating with the confirmed test seller, use the preference's init_point.
  function checkoutLink(preference, storedId) {
    if (String(preference.collector_id) !== String(token.user_id) || preference.external_reference !== order.id ||
        preference.id !== storedId) return reply({error:"O checkout não corresponde ao pedido."},502);
    const knownTestSeller = String(token.user_id) === previewSellerId;
    const address = knownTestSeller ? preference.init_point : preference.sandbox_init_point;
    const origin = knownTestSeller ? "https://www.mercadopago.com.br" : "https://sandbox.mercadopago.com.br";
    if (!URL.canParse(address) || new URL(address).origin !== origin) return reply({error:"Endereço de checkout inválido."},502);
    return reply({url:address});
  }
  async function reopen(row) {
    if (row.merchant !== String(token.user_id)) return reply({error:"A conta recebedora deste pedido mudou."},409);
    const result = await fetch("https://api.mercadopago.com/checkout/preferences/" + encodeURIComponent(row.preference_id),
      {headers:{Authorization:"Bearer "+token.access_token},cache:"no-store"});
    if (!result.ok) return reply({error:"Não foi possível consultar o checkout do pedido."},502);
    return checkoutLink(await result.json(), row.preference_id);
  }
  const existing = await cached();
  if (existing.error) throw existing.error;
  if (existing.data && existing.data.preference_id !== legacyPreference) return await reopen(existing.data);
  const payload = {
    external_reference: order.id,
    items: [{title:"Pedido na loja " + order.store_name, quantity:1, currency_id:"BRL", unit_price:total/100}],
    ...(fee > 0 ? {marketplace_fee:fee/100} : {})
  };
  const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
    method:"POST", headers:{Authorization:"Bearer "+token.access_token,"Content-Type":"application/json","X-Idempotency-Key":order.id+"-rm-v2"},
    body:JSON.stringify(payload)
  });
  if (!response.ok) return reply({error:"O Mercado Pago recusou a criação do checkout de teste."},502);
  const preference = await response.json();
  if (!preference.id || String(preference.collector_id)!==String(token.user_id) ||
      !URL.canParse(preference.sandbox_init_point) || new URL(preference.sandbox_init_point).origin!=="https://sandbox.mercadopago.com.br") {
    return reply({error:"Não foi possível confirmar o destino de teste da loja."},502);
  }
  const record = {
    order_id:order.id, merchant:String(token.user_id), preference_id:preference.id, checkout_url:preference.sandbox_init_point
  };
  const table=db.from("mp_test_checkouts");
  const saved=existing.data ? await table.update(record).eq("order_id",order.id).eq("preference_id",legacyPreference).select("preference_id").maybeSingle() : await table.insert(record).select("preference_id").single();
  if (saved.error || !saved.data) {
    if (saved.error && saved.error.code!=="23505") throw saved.error;
    const winner=await cached();
    if (winner.error || winner.data?.merchant!==String(token.user_id)) return reply({error:"Confira a conta recebedora da loja."},409);
    return await reopen(winner.data);
  }
  return checkoutLink(preference, preference.id);
 } catch {return reply({error:"Não foi possível concluir a operação."},503);}
});
