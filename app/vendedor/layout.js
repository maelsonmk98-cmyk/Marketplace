"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

import {
  ShoppingBag,
  LayoutDashboard,
  Store,
  Layers,
  Package,
  Truck,
  Wallet,
  BarChart3,
  Megaphone,
  Settings,
  ArrowLeft,
  Menu,
  X
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const menus = [
  {
    nome: "Visão geral",
    icon: LayoutDashboard,
    href: "/vendedor"
  },
  {
    nome: "Minha loja",
    icon: Store,
    href: "/vendedor/minha-loja"
  },
  {
    nome: "Meus produtos",
    icon: ShoppingBag
  },
  {
    nome: "Estoque",
    icon: Layers
  },
  {
    nome: "Pedidos",
    icon: Package
  },
  {
    nome: "Entregas",
    icon: Truck
  },
  {
    nome: "Financeiro",
    icon: Wallet
  },
  {
    nome: "Relatórios",
    icon: BarChart3
  },
  {
    nome: "Promoções",
    icon: Megaphone
  },
  {
    nome: "Configurações",
    icon: Settings
  }
];

export default function VendedorLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [autorizado, setAutorizado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menuAberto, setMenuAberto] = useState(false);
  const [empresa, setEmpresa] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    let versao = 0;

    async function verificarAcesso() {
      const atual = ++versao;

      setLoading(true);
      setAutorizado(false);
      setErro("");

      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser();

        if (!ativo || atual !== versao) return;

        if (authError || !user) {
          router.replace("/login");
          return;
        }

        const { data: perfil, error: perfilError } =
          await supabase
            .from("profiles")
            .select("role, active")
            .eq("id", user.id)
            .single();

        if (!ativo || atual !== versao) return;

        if (perfilError) throw perfilError;

        if (
          perfil.active !== true ||
          perfil.role !== "seller"
        ) {
          router.replace("/");
          return;
        }

        const {
          data: cadastro,
          error: cadastroError
        } = await supabase
          .from("seller_applications")
          .select("business_name, status")
          .eq("user_id", user.id)
          .maybeSingle();

        if (!ativo || atual !== versao) return;

        if (cadastroError) throw cadastroError;

        if (
          !cadastro ||
          cadastro.status !== "approved"
        ) {
          router.replace("/quero-vender/cadastro");
          return;
        }

        setEmpresa(cadastro.business_name);
        setAutorizado(true);
        setLoading(false);

      } catch (error) {
        if (!ativo || atual !== versao) return;

        setAutorizado(false);
        setErro(
          "Não foi possível verificar seu acesso."
        );
        setLoading(false);
      }
    }

    verificarAcesso();

    const { data: listener } =
      supabase.auth.onAuthStateChange(
        (event) => {
          if (event === "SIGNED_OUT") {
            versao++;
            setAutorizado(false);
            router.replace("/login");
          }
        }
      );

    window.addEventListener(
      "focus",
      verificarAcesso
    );

    return () => {
      ativo = false;

      listener.subscription.unsubscribe();

      window.removeEventListener(
        "focus",
        verificarAcesso
      );
    };

  }, [router, pathname]);

  if (loading) {
    return (
      <div className="admin-loading">
        Verificando acesso do vendedor...
      </div>
    );
  }

  if (erro) {
    return (
      <div className="admin-loading">
        <p>{erro}</p>

        <Link href="/">
          Voltar ao marketplace
        </Link>
      </div>
    );
  }

  if (!autorizado) return null;

  return (
    <div className="admin-shell">

      <aside
        className={`admin-sidebar ${
          menuAberto
            ? "admin-sidebar-open"
            : ""
        }`}
      >

        <Link
          href="/vendedor"
          className="admin-brand"
        >
          <ShoppingBag size={30} />
          Alcance
        </Link>

        <div className="admin-subtitle">
          CENTRAL DO VENDEDOR
        </div>

        <nav className="admin-navigation">

          {menus.map(item => {
            const Icon = item.icon;

            return item.href ? (

              <Link
                key={item.nome}
                href={item.href}
                onClick={() => setMenuAberto(false)}
                className={
                  pathname === item.href
                    ? "admin-nav-active"
                    : ""
                }
              >
                <Icon size={19} />
                {item.nome}
              </Link>

            ) : (

              <button
                key={item.nome}
                disabled
              >
                <Icon size={19} />
                {item.nome}
              </button>

            );
          })}

        </nav>

        <Link
          href="/"
          className="admin-back"
        >
          <ArrowLeft size={19} />
          Ver marketplace
        </Link>

      </aside>

      {menuAberto && (

        <div
          className="admin-overlay"
          onClick={() => setMenuAberto(false)}
        />

      )}

      <div className="admin-body">

        <header className="admin-header">

          <button
            type="button"
            className="admin-mobile-toggle"
            aria-label="Abrir ou fechar menu"
            aria-expanded={menuAberto}
            onClick={() =>
              setMenuAberto(!menuAberto)
            }
          >
            {menuAberto ? <X /> : <Menu />}
          </button>

          <strong>
            Central do vendedor
          </strong>

          <div className="admin-header-user">
            <Store size={21} />
            {empresa}
          </div>

        </header>

        <main className="admin-content">
          {children}
        </main>

      </div>

    </div>
  );
}
