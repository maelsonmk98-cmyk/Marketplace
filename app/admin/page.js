"use client";

import { useEffect, useState } from "react";

import {
  Users,
  Store,
  ShoppingBag,
  Package,
  Wallet,
  Truck,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Layers
} from "lucide-react";

import { money } from "../../lib/catalog";
import { supabase } from "../../lib/supabase";

export default function AdminDashboard() {
  const [dados, setDados] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  async function carregarDados() {
    setLoading(true);
    setErro("");
    setDados(null);

    try {
      const { data: admin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || admin !== true) {
        throw new Error("Acesso não autorizado.");
      }

      const resultados = await Promise.all([
        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true }),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "buyer"),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "seller"),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("role", "admin"),

        supabase
          .from("profiles")
          .select("id", { count: "exact", head: true })
          .eq("active", true),

        supabase
          .from("categories")
          .select("id", { count: "exact", head: true })
          .eq("active", true),

        supabase
          .from("products")
          .select("id", { count: "exact", head: true }),

        supabase.from("marketplace_fees").select("buyer_fee_bps, delivery_fee_cents").single()
      ]);

      for (const resultado of resultados) {
        if (resultado.error) throw resultado.error;
      }

      setDados({
        usuarios: resultados[0].count,
        compradores: resultados[1].count,
        vendedores: resultados[2].count,
        administradores: resultados[3].count,
        ativos: resultados[4].count,
        categorias: resultados[5].count,
        produtos: resultados[6].count,
        taxas: resultados[7].data
      });

    } catch (error) {
      setErro(
        "Não foi possível carregar os indicadores. " +
        error.message
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarDados();
  }, []);

  const indicadores = [
    {
      titulo: "Usuários cadastrados",
      valor: dados?.usuarios,
      icon: Users
    },
    {
      titulo: "Compradores",
      valor: dados?.compradores,
      icon: UserCheck
    },
    {
      titulo: "Vendedores",
      valor: dados?.vendedores,
      icon: Store
    },
    {
      titulo: "Administradores",
      valor: dados?.administradores,
      icon: ShieldCheck
    },
    {
      titulo: "Usuários ativos",
      valor: dados?.ativos,
      icon: Users
    },
    {
      titulo: "Categorias ativas",
      valor: dados?.categorias,
      icon: Layers
    },
    {
      titulo: "Produtos cadastrados",
      valor: dados?.produtos,
      icon: ShoppingBag
    },
    {
      titulo: "Pedidos realizados",
      valor: null,
      icon: Package
    },
    {
      titulo: "Total em vendas",
      valor: null,
      icon: Wallet
    },
    {
      titulo: "Entregas realizadas",
      valor: null,
      icon: Truck
    }
  ];

  return (
    <div className="dashboard">

      <div className="dashboard-heading">
        <div>
          <h1>Visão geral</h1>
          <p>
            Acompanhe o desempenho do marketplace Alcance.
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={carregarDados}
          disabled={loading}
        >
          <RefreshCw size={17} />
          {loading ? "Atualizando..." : "Atualizar"}
        </button>
      </div>

      {erro && (
        <div className="auth-error" role="alert">
          {erro}
        </div>
      )}

      <div className="dashboard-grid">

        {indicadores.map((item, index) => {
          const Icon = item.icon;

          return (
            <div
              className="dashboard-card"
              key={item.titulo}
            >
              <div className="dashboard-card-icon">
                <Icon size={24} />
              </div>

              <p>{item.titulo}</p>

              <h2>
                {item.valor ?? "—"}
              </h2>

              <small>
                {index >= 7
                  ? "Em desenvolvimento"
                  : loading
                  ? "Carregando..."
                  : erro
                  ? "Indisponível"
                  : "Dados do marketplace"}
              </small>
            </div>
          );
        })}

      </div>

      <div className="dashboard-bottom">

        <section className="dashboard-panel">

          <h2>Condições comerciais</h2>

          <p className="dashboard-panel-description">
            Planejamento da fase de lançamento.
          </p>

          <div className="dashboard-setting">
            <span>Tarifa do comprador</span>
            <strong>{dados?.taxas ? `${(dados.taxas.buyer_fee_bps / 100).toLocaleString("pt-BR")}%` : "—"}</strong>
          </div>

          <div className="dashboard-setting">
            <span>Taxa de entrega</span>
            <strong>{dados?.taxas ? (dados.taxas.delivery_fee_cents === 0 ? "Grátis" : money.format(dados.taxas.delivery_fee_cents / 100)) : "—"}</strong>
          </div>

          <div className="dashboard-setting">
            <span>Retirada na loja</span>
            <strong>Grátis</strong>
          </div>

          <div className="dashboard-setting">
            <span>Tarifa da plataforma ao vendedor</span>
            <strong>0%</strong>
          </div>

        </section>

        <section className="dashboard-panel">

          <h2>Informações da plataforma</h2>

          <p className="dashboard-panel-description">
            Informações iniciais da operação.
          </p>

          <div className="dashboard-setting">
            <span>Marketplace</span>
            <b>Alcance</b>
          </div>

          <div className="dashboard-setting">
            <span>Cidade</span>
            <b>Barra da Estiva - BA</b>
          </div>

          <div className="dashboard-setting">
            <span>Operação</span>
            <b>Fase de testes</b>
          </div>

          <div className="dashboard-setting">
            <span>Pagamentos online</span>
            <b>Em desenvolvimento</b>
          </div>

        </section>

      </div>

    </div>
  );
}
