"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";

import {
  ShoppingBag,
  LayoutDashboard,
  Users,
  Store,
  Building2,
  Layers,
  Package,
  Truck,
  Wallet,
  BarChart3,
  Settings,
  ArrowLeft,
  ShieldCheck,
  MessageSquare,
  Menu,
  X
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const menus = [
  {
    nome: "Visão geral",
    icon: LayoutDashboard,
    href: "/admin"
  },
  {
    nome: "Usuários",
    icon: Users,
    href: "/admin/usuarios"
  },
  {
    nome: "Vendedores",
    icon: Store,
    href: "/admin/vendedores"
  },
  {
    nome: "Lojas",
    icon: Building2,
    href: "/admin/lojas"
  },
  {
    nome: "Produtos",
    icon: ShoppingBag,
    href: "/admin/produtos"
  },
  {
    nome: "Categorias",
    icon: Layers,
    href: "/admin/categorias"
  },
  {
    nome: "Pedidos",
    icon: Package,
    href: "/admin/pedidos"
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
    nome: "Atendimento",
    icon: MessageSquare,
    href: "/admin/atendimento"
  },
  {
    nome: "Taxas",
    icon: Wallet,
    href: "/admin/taxas"
  },
  {
    nome: "Segurança",
    icon: Settings,
    href: "/admin/seguranca"
  }
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();

  const [autorizado, setAutorizado] = useState(false);
  const [loading, setLoading] = useState(true);
  const [menuAberto, setMenuAberto] = useState(false);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;
    let versao = 0;

    async function verificarAcesso() {
      const atual = ++versao;

      setAutorizado(false);
      setLoading(true);
      setErro("");

      try {
        const { data, error } =
          await supabase.auth.getUser();

        if (!ativo || atual !== versao) return;

        if (error || !data.user) {
          router.replace("/login");
          return;
        }

        const { data: admin, error: adminError } =
          await supabase.rpc("is_admin");

        if (!ativo || atual !== versao) return;

        if (adminError) throw adminError;

        if (admin !== true) {
          const { data: profile, error: profileError } = await supabase
            .from("profiles").select("role, active").eq("id", data.user.id).single();
          if (!ativo || atual !== versao) return;
          if (profileError) throw profileError;
          if (!profile.active || profile.role !== "admin") {
            router.replace("/");
            return;
          }
          if (pathname !== "/admin/seguranca") {
            router.replace("/admin/seguranca");
            return;
          }
        }

        setAutorizado(true);
        setLoading(false);

      } catch (error) {
        if (!ativo || atual !== versao) return;

        setAutorizado(false);
        setErro("Não foi possível verificar seu acesso.");
        setLoading(false);
      }
    }

    verificarAcesso();

    const { data: listener } =
      supabase.auth.onAuthStateChange((event) => {
        if (event === "SIGNED_OUT") {
          versao++;
          setAutorizado(false);
          router.replace("/login");
        }
      });

    return () => {
      ativo = false;
      listener.subscription.unsubscribe();
    };

  }, [router, pathname]);

  if (loading) {
    return (
      <div className="admin-loading">
        Verificando acesso administrativo...
      </div>
    );
  }

  if (erro) {
    return (
      <div className="admin-loading">
        <p>{erro}</p>
        <Link href="/">Voltar ao marketplace</Link>
      </div>
    );
  }

  if (!autorizado) return null;

  return (
    <div className="admin-shell">

      <aside
        className={`admin-sidebar ${
          menuAberto ? "admin-sidebar-open" : ""
        }`}
      >

        <Link href="/admin" className="admin-brand">
          <ShoppingBag size={30} />
          Alcance
        </Link>

        <div className="admin-subtitle">
          PAINEL ADMINISTRATIVO
        </div>

        <nav className="admin-navigation">

          {menus.map((item) => {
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

        <Link href="/" className="admin-back">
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
            className="admin-mobile-toggle"
            aria-label="Abrir ou fechar menu"
            aria-expanded={menuAberto}
            onClick={() => setMenuAberto(!menuAberto)}
          >
            {menuAberto ? <X /> : <Menu />}
          </button>

          <strong>Administração</strong>

          <div className="admin-header-user">
            <ShieldCheck size={21} />
            Administrador
          </div>

        </header>

        <main className="admin-content">
          {children}
        </main>

      </div>

    </div>
  );
}
