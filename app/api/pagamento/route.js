export async function POST(request) {
  if (process.env.VERCEL_ENV !== "preview") return new Response(null,{status:404});
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer ")) return new Response(null,{status:401});
  const body = await request.json().catch(()=>null);
  if (typeof body?.id !== "string") return new Response(null,{status:400});
  const result = await fetch(process.env.NEXT_PUBLIC_SUPABASE_URL + "/functions/v1/repasse", {
    method:"POST", headers:{Authorization:authorization,apikey:process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,"Content-Type":"application/json"},
    body:JSON.stringify({action:"checkout",id:body.id}),cache:"no-store"
  });
  return new Response(result.body,{status:result.status,headers:{"Content-Type":"application/json","Cache-Control":"no-store"}});
}
