"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";

import {
  User,
  ChevronDown,
  Package,
  Heart,
  MapPin,
  Store,
  ShieldCheck,
  LogOut
} from "lucide-react";

import { supabase } from "../lib/supabase";

export default function UserMenu() {
  const [perfil, setPerfil] = useState(null);
  const [loading, setLoading] = useState(true);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState("");
  const menuRef = useRef(null);

  useEffect(() => {
    let ativo = true;
    let versao = 0;

    async function carregarPerfil(session) {
      const atual = ++versao;

      if (!session) {
        if (ativo) {
          setPerfil(null);
          setLoading(false);
        }
        return;
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("full_name, role, active")
        .eq("id", session.user.id)
        .single();

      if (!ativo || atual !== versao) return;

      if (error || !data || !data.active) {
        setPerfil(null);
      } else {
        setPerfil(data);
      }

      setLoading(false);
    }

    async function atualizarPerfil() {
      const { data } =
        await supabase.auth.getSession();

      if (ativo) {
        carregarPerfil(data.session);
      }
    }

    const { data: listener } =
      supabase.auth.onAuthStateChange(
        (event, session) => {
          setTimeout(() => {
            if (ativo) carregarPerfil(session);
          }, 0);
        }
      );

    window.addEventListener(
      "focus",
      atualizarPerfil
    );

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();

      window.removeEventListener(
        "focus",
        atualizarPerfil
      );
    };
  }, []);

  useEffect(() => {
    function fecharMenu(event) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target)
      ) {
        setAberto(false);
      }
    }

    function fecharComEscape(event) {
      if (event.key === "Escape") {
        setAberto(false);
      }
    }

    document.addEventListener(
      "mousedown",
      fecharMenu
    );

    document.addEventListener(
      "keydown",
      fecharComEscape
    );

    return () => {
      document.removeEventListener(
        "mousedown",
        fecharMenu
      );

      document.removeEventListener(
        "keydown",
        fecharComEscape
      );
    };
  }, []);

  async function sair() {
    setErro("");

    const { error } =
      await supabase.auth.signOut();

    if (error) {
      setErro(
        "Não foi possível sair. Tente novamente."
      );
      return;
    }

    setPerfil(null);
    setAberto(false);
    window.location.href = "/";
  }

  if (loading) {
    return (
      <div className="user-menu">
        <User size={25} />
      </div>
    );
  }

  const primeiroNome =
    perfil?.full_name?.trim().split(" ")[0]
    || "cliente";

  return (
    <div className="user-menu" ref={menuRef}>

      <button
        type="button"
        className="user-menu-trigger"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        aria-label="Menu da conta"
      >

        <User size={25} />

        <div className="user-menu-text">

          <small>
            Olá, {perfil
              ? primeiroNome
              : "visitante"}!
          </small>

          <strong>
            {perfil
              ? "Minha conta"
              : "Entre ou cadastre-se"}
          </strong>

        </div>

        <ChevronDown size={15} />

      </button>

      {aberto && (

        <div className="user-dropdown">

          {!perfil ? (

            <>

              <div className="user-dropdown-title">
                Bem-vindo à Alcance!
              </div>

              <Link
                href="/login"
                className="user-dropdown-login"
                onClick={() => setAberto(false)}
              >
                Entrar
              </Link>

              <Link
                href="/cadastro"
                className="user-dropdown-register"
                onClick={() => setAberto(false)}
              >
                Criar minha conta
              </Link>

              <hr />

              <Link
                href="/quero-vender"
                onClick={() => setAberto(false)}
              >
                <Store size={18} />
                Quero vender
              </Link>

            </>

          ) : (

            <>

              <div className="user-dropdown-title">
                Olá, {primeiroNome}!
              </div>

              <button disabled>
                <User size={18} />
                Minha conta
              </button>

              <button disabled>
                <Package size={18} />
                Meus pedidos
              </button>

              <button disabled>
                <Heart size={18} />
                Favoritos
              </button>

              <button disabled>
                <MapPin size={18} />
                Meus endereços
              </button>

              <hr />

              {perfil.role === "buyer" && (

                <Link
                  href="/quero-vender"
                  onClick={() => setAberto(false)}
                >
                  <Store size={18} />
                  Quero vender
                </Link>

              )}

              {perfil.role === "seller" && (

                <Link
                  href="/vendedor"
                  onClick={() => setAberto(false)}
                >
                  <Store size={18} />
                  Painel do vendedor
                </Link>

              )}

              {perfil.role === "admin" && (

                <Link
                  href="/admin"
                  onClick={() => setAberto(false)}
                >
                  <ShieldCheck size={18} />
                  Painel administrativo
                </Link>

              )}

              <hr />

              <button
                type="button"
                className="user-logout"
                onClick={sair}
              >
                <LogOut size={18} />
                Sair da conta
              </button>

              {erro && (
                <p role="alert">{erro}</p>
              )}

            </>

          )}

        </div>

      )}

    </div>
  );
}
