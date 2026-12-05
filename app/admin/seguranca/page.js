"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import styles from "./seguranca.module.css";

const mfa = supabase.auth.mfa;

async function consultarMfa() {
  const { data: factors, error: factorsError } = await mfa.listFactors();
  if (factorsError) throw factorsError;

  const { data: session, error: sessionError } =
    await mfa.getAuthenticatorAssuranceLevel();
  if (sessionError) throw sessionError;

  return {
    factors: factors.totp,
    pending: factors.all.filter(
      (factor) => factor.factor_type === "totp" && factor.status === "unverified"
    ),
    currentLevel: session.currentLevel,
    hasVerifiedFactor: factors.all.some((factor) => factor.status === "verified")
  };
}

const verificationMessages = {
  mfa_verification_failed: "Código incorreto ou expirado. Digite o código atual do aplicativo.",
  mfa_challenge_expired: "O código expirou. Use o código atual do aplicativo.",
  over_request_rate_limit: "Muitas tentativas. Aguarde um momento antes de tentar novamente."
};

export default function SegurancaPage() {
  const [status, setStatus] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [ocupado, setOcupado] = useState(false);
  const [cadastro, setCadastro] = useState(null);
  const [selecionado, setSelecionado] = useState("");
  const [codigo, setCodigo] = useState("");
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    let ativo = true;

    consultarMfa()
      .then((dados) => {
        if (ativo) setStatus(dados);
      })
      .catch(() => {
        if (ativo) setErro("Não foi possível consultar seus autenticadores.");
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });

    return () => { ativo = false; };
  }, []);

  async function executar(acao, erroPadrao) {
    setOcupado(true);
    setErro("");
    setMensagem("");

    try {
      await acao();
    } catch (error) {
      setErro(verificationMessages[error?.code] ?? erroPadrao);
    } finally {
      setOcupado(false);
    }
  }

  function atualizar() {
    return executar(async () => {
      setStatus(await consultarMfa());
    }, "Não foi possível atualizar seus autenticadores.");
  }

  function iniciarCadastro() {
    return executar(async () => {
      const atual = await consultarMfa();
      setStatus(atual);

      if (atual.hasVerifiedFactor && atual.currentLevel !== "aal2") {
        setErro("Confirme um autenticador já cadastrado antes de adicionar outro.");
        return;
      }

      for (const factor of atual.pending) {
        const { error } = await mfa.unenroll({ factorId: factor.id });
        if (error && error.code !== "mfa_factor_not_found") throw error;
      }

      const { data, error } = await mfa.enroll({
        factorType: "totp",
        issuer: "Marketplace Alcance"
      });
      if (error) throw error;

      setCodigo("");
      setCadastro(data);
    }, "Não foi possível gerar o QR code. Tente novamente.");
  }

  function cancelarCadastro() {
    return executar(async () => {
      const { error } = await mfa.unenroll({ factorId: cadastro.id });
      if (error && error.code !== "mfa_factor_not_found") throw error;
      setCadastro(null);
      setCodigo("");
      setStatus(await consultarMfa());
    }, "Não foi possível cancelar a configuração. Tente novamente.");
  }

  const fator = cadastro?.id
    ?? status?.factors.find((item) => item.id === selecionado)?.id
    ?? status?.factors[0]?.id;

  function confirmarCodigo(event) {
    event.preventDefault();
    if (!fator || !/^[0-9]{6}$/.test(codigo)) return;

    return executar(async () => {
      const { error } = await mfa.challengeAndVerify({
        factorId: fator,
        code: codigo
      });
      setCodigo("");
      if (error) throw error;

      setCadastro(null);
      setMensagem(cadastro ? "Autenticador cadastrado." : "Segundo fator confirmado nesta sessão.");
      setStatus(null);
      setStatus(await consultarMfa());
    }, "Não foi possível confirmar o código. Atualize o status ou tente novamente.");
  }

  const precisaConfirmar = status?.hasVerifiedFactor && status?.currentLevel !== "aal2";
  const quantidade = status?.factors.length ?? 0;

  return (
    <section className={styles.page} aria-labelledby="seguranca-titulo">
      <h1 id="seguranca-titulo">Segurança da conta</h1>
      <div className={styles.card}>
        <h2><ShieldCheck size={24} aria-hidden="true" /> Autenticação em dois fatores</h2>
        {erro && <p role="alert" className={styles.error}>{erro}</p>}
        {mensagem && <p role="status" className={styles.success}>{mensagem}</p>}

        {carregando ? (
          <p role="status">Consultando seus autenticadores…</p>
        ) : !status ? (
          <button type="button" className={styles.secondary} onClick={atualizar} disabled={ocupado}>
            Atualizar status
          </button>
        ) : (
          <>
            <p>{quantidade === 0
              ? "Cadastre um aplicativo autenticador para gerar os códigos da sua conta."
              : quantidade === 1 ? "1 autenticador cadastrado." : `${quantidade} autenticadores cadastrados.`}
            </p>
            {status.currentLevel === "aal2" ? (
              <p>Segundo fator confirmado nesta sessão. <Link href="/admin">Abrir o painel</Link></p>
            ) : <p>Confirme o segundo fator para acessar as funções administrativas.</p>}

            {!cadastro && !precisaConfirmar && (
              <>
                {quantidade === 1 && (
                  <p>Para ter um acesso de reserva, cadastre um autenticador em outro dispositivo.</p>
                )}
                {status.pending.length > 0 && (
                  <p>Um novo QR code substituirá os cadastros ainda não confirmados.</p>
                )}
                <button type="button" className={styles.primary} onClick={iniciarCadastro} disabled={ocupado}>
                  {quantidade ? "Adicionar outro autenticador" : "Configurar autenticador"}
                </button>
                {quantidade > 0 && (
                  <button type="button" className={styles.secondary} onClick={atualizar} disabled={ocupado}>
                    Atualizar status
                  </button>
                )}
              </>
            )}

            {precisaConfirmar && !fator && (
              <p>Esta conta já tem outro tipo de segundo fator. Use o método cadastrado para confirmar o acesso.</p>
            )}

            {(cadastro || (precisaConfirmar && fator)) && (
              <form className={styles.form} onSubmit={confirmarCodigo}>
                {cadastro ? (
                  <>
                    <p>Escaneie o QR code com seu aplicativo autenticador.</p>
                    <img className={styles.qr} width={200} height={200} src={cadastro.totp.qr_code}
                      alt="QR code de configuração do autenticador" />
                    <details>
                      <summary>Configurar com uma chave manual</summary>
                      <p>Insira esta chave no aplicativo e escolha o tipo baseado em tempo.</p>
                      <code className={styles.secret}>{cadastro.totp.secret}</code>
                    </details>
                  </>
                ) : quantidade > 1 ? (
                  <div className={styles.field}>
                    <label htmlFor="autenticador">Autenticador</label>
                    <select id="autenticador" value={fator} disabled={ocupado} onChange={(event) => {
                      setSelecionado(event.target.value);
                      setCodigo("");
                    }}>
                      {status.factors.map((item, index) => (
                        <option key={item.id} value={item.id}>
                          {item.friendly_name || `Autenticador ${index + 1}`}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}

                <label>
                  Código de 6 dígitos
                  <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    value={codigo} onChange={(event) => setCodigo(event.target.value.replace(/[^0-9]/g, ""))}
                    disabled={ocupado} required pattern="[0-9]{6}" />
                </label>
                <div className={styles.actions}>
                  <button type="submit" className={styles.primary} disabled={ocupado || codigo.length !== 6}>
                    {cadastro ? "Confirmar cadastro" : "Confirmar sessão"}
                  </button>
                  {cadastro && (
                    <button type="button" className={styles.secondary} onClick={cancelarCadastro} disabled={ocupado}>
                      Cancelar
                    </button>
                  )}
                </div>
              </form>
            )}
          </>
        )}
      </div>
    </section>
  );
}
