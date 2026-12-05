"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
export default function Financeiro(){
  const [notice,setNotice]=useState("");
  useEffect(()=>{
    const params=new URLSearchParams(location.hash.slice(1));
    const state=params.get("state"), code=params.get("code");
    if(!state || !code) return;
    history.replaceState(null,"",location.pathname);
    setNotice("Confirmando vínculo…");
    supabase.functions.invoke("repasse",{body:{action:"finish",state,code}})
      .then(({data})=>setNotice(data?.connected ? "Conta de teste vinculada." : "O vínculo expirou ou foi recusado. Conecte novamente."));
  },[]);
  async function connect(){
    setNotice("Abrindo Mercado Pago…");
    const {data,error}=await supabase.functions.invoke("repasse",{body:{action:"connect"}});
    if(error || !data?.url){setNotice("Conexão de teste indisponível. Confira se você entrou na sua loja e tente novamente.");return;}
    window.location.assign(data.url);
  }
  return <section><h1>Recebimentos</h1><p>Vincule a conta de teste da sua loja para experimentar a divisão do pagamento.</p><button className="btn-primary" onClick={connect}>Conectar Mercado Pago de teste</button><p role="status">{notice}</p></section>;
}
