"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ShoppingBag,
  ArrowLeft,
  Eye,
  EyeOff
} from "lucide-react";

import { supabase } from "../../lib/supabase";

export default function Login() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");

  async function entrar(event) {
    event.preventDefault();

    setErro("");
    setLoading(true);

    try {
      const { data, error } =
        await supabase.auth.signInWithPassword({
          email: email.trim(),
          password: senha
        });

      if (error) throw error;

      const { data: perfil, error: perfilError } =
        await supabase
          .from("profiles")
          .select("role, active")
          .eq("id", data.user.id)
          .single();

      if (perfilError || !perfil) {
        await supabase.auth.signOut();
        throw new Error("Perfil não encontrado.");
      }

      if (!perfil.active) {
        await supabase.auth.signOut();
        throw new Error("Sua conta está desativada.");
      }

      const checkout = new URLSearchParams(window.location.search).get("checkout");
      router.replace(checkout ? "/checkout?" + new URLSearchParams(checkout).toString() : "/");
      router.refresh();

    } catch (error) {
      if (error.message === "Invalid login credentials") {
        setErro("E-mail ou senha incorretos.");
      } else if (error.message === "Email not confirmed") {
        setErro("Confirme seu e-mail antes de entrar.");
      } else {
        setErro(error.message);
      }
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

        <h1>Bem-vindo de volta!</h1>

        <p className="auth-description">
          Entre na sua conta para continuar.
        </p>

        <form onSubmit={entrar} className="auth-form">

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

            <div style={{ position: "relative" }}>
              <input
                type={mostrarSenha ? "text" : "password"}
                placeholder="Digite sua senha"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                style={{ paddingRight: "45px" }}
                required
              />

              <button
                type="button"
                aria-label={
                  mostrarSenha ? "Ocultar senha" : "Mostrar senha"
                }
                onClick={() => setMostrarSenha(!mostrarSenha)}
                style={{
                  position: "absolute",
                  right: "12px",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  color: "#64748B",
                  cursor: "pointer"
                }}
              >
                {mostrarSenha
                  ? <EyeOff size={20} />
                  : <Eye size={20} />
                }
              </button>
            </div>
          </label>

          {erro && (
            <div className="auth-error" role="alert">
              {erro}
            </div>
          )}

          <button
            type="submit"
            className="btn-primary auth-button"
            disabled={loading}
          >
            {loading ? "Entrando..." : "Entrar"}
          </button>

          <Link href="/recuperar-senha">Esqueci minha senha</Link>
        </form>

        <p
          style={{
            textAlign: "center",
            marginTop: "25px",
            fontSize: "14px"
          }}
        >
          Ainda não tem uma conta?{" "}
          <Link
            href="/cadastro"
            style={{
              color: "#FF7900",
              fontWeight: "bold"
            }}
          >
            Cadastre-se
          </Link>
        </p>

        <p className="auth-footer">
          O comércio da sua cidade ao seu alcance.
        </p>
      </div>
    </main>
  );
}
