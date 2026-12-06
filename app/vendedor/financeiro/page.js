"use client";
import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";
async function failureMessage(error, fallback) {
  try {
    const response = await error?.context?.json();
    return typeof response?.error === "string" && response.error ? response.error : fallback;
  } catch {
    return fallback;
  }
}

export default function Financeiro(){
  const [notice,setNotice]=useState("");
  const [connected,setConnected]=useState(false);
  useEffect(()=>{
    const params=new URLSearchParams(location.hash.slice(1));
    const state=params.get("state"), code=params.get("code");
    if(!state || !code){
      supabase.functions.invoke("repasse",{body:{action:"status"}}).then(({data,error})=>{
        if(error) setNotice("Não foi possível consultar a conexão.");
        else setConnected(data?.connected===true);
      });
      return;
    }
    history.replaceState(null,"",location.pathname);
    setNotice("Confirmando vínculo…");
    supabase.functions.invoke("repasse",{body:{action:"finish",state,code}})
      .then(async ({data,error})=>{setConnected(data?.connected===true);setNotice(data?.connected ? "" : await failureMessage(error,"Não foi possível confirmar a conexão da loja."));});
  },[]);
  async function connect(){
    setNotice("Abrindo Mercado Pago…");
    const {data,error}=await supabase.functions.invoke("repasse",{body:{action:"connect"}});
    if(error || !data?.url){setNotice(await failureMessage(error,"Conexão de teste indisponível. Confira se você entrou na sua loja e tente novamente."));return;}
    window.location.assign(data.url);
  }
  return <section><h1>Recebimentos</h1>{connected ? <p role="status">Conta de teste vinculada ao Mercado Pago.</p> : <><p>Autorize usando a conta de vendedor de teste do Mercado Pago destinada a esta loja.</p><button className="btn-primary" onClick={connect}>Conectar Mercado Pago de teste</button></>}<p role="status">{notice}</p></section>;
}
