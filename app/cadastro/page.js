"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingBag, ArrowLeft } from "lucide-react";
import { supabase } from "../../lib/supabase";

export default function Cadastro() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  async function cadastrar(event) {
    event.preventDefault();

    setErro("");
    setSucesso("");

    if (nome.trim().length < 3) {
      setErro("Informe seu nome completo.");
      return;
    }

    if (senha.length < 8) {
      setErro("A senha deve ter pelo menos 8 caracteres.");
      return;
    }

    if (senha !== confirmarSenha) {
      setErro("As senhas não coincidem.");
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password: senha,
        options: {
          data: {
            full_name: nome.trim()
          },
          emailRedirectTo: window.location.origin
        }
      });

      if (error) throw error;

      if (data.session) {
        setSucesso("Cadastro realizado com sucesso!");
      } else {
        setSucesso(
          "Confira seu e-mail para confirmar o cadastro."
        );
      }

      setSenha("");
      setConfirmarSenha("");
    } catch (error) {
      setErro(
        "Não foi possível concluir o cadastro. " +
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <Link href="/" className="auth-back">
        <ArrowLeft size={18} />
        Voltar ao marketplace
      </Link>

      <div className="auth-card">
        <Link href="/" className="auth-brand">
          <ShoppingBag size={36} />
          Alcance
        </Link>

        <h1>Crie sua conta</h1>

        <p className="auth-description">
          Compre nas melhores lojas da sua cidade.
        </p>

        <form onSubmit={cadastrar} className="auth-form">
          <label>
            Nome completo
            <input
              type="text"
              placeholder="Digite seu nome"
              autoComplete="name"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              required
            />
          </label>

          <label>
            E-mail
            <input
              type="email"
              placeholder="Digite seu e-mail"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Senha
            <input
              type="password"
              placeholder="Mínimo de 8 caracteres"
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              minLength={8}
              required
            />
          </label>

          <label>
            Confirmar senha
            <input
              type="password"
              placeholder="Digite sua senha novamente"
              autoComplete="new-password"
              value={confirmarSenha}
              onChange={(e) =>
                setConfirmarSenha(e.target.value)
              }
              required
            />
          </label>

          {erro && (
            <div className="auth-error" role="alert">
              {erro}
            </div>
          )}

          {sucesso && (
            <div className="auth-success" role="status">
              {sucesso}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary auth-button"
            disabled={loading || Boolean(sucesso)}
          >
            {loading ? "Criando conta..." : "Criar minha conta"}
          </button>
        </form>

        <p className="auth-footer">
          O comércio da sua cidade ao seu alcance.
        </p>
      </div>
    </main>
  );
}
