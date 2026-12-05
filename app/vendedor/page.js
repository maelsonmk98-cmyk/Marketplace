"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import {
  Wallet,
  Package,
  ShoppingBag,
  Banknote,
  Store,
  BarChart3,
  ShieldCheck,
  ArrowRight,
  ClipboardList,
  Image,
  PlusCircle
} from "lucide-react";

import { supabase } from "../../lib/supabase";

const indicadores = [
  {
    titulo: "Vendas totais",
    valor: "—",
    icon: Wallet
  },
  {
    titulo: "Solicitações pendentes",
    valor: "—",
    icon: Package
  },
  {
    titulo: "Produtos ativos",
    valor: "—",
    icon: ShoppingBag
  },
  {
    titulo: "Saldo disponível",
    valor: "—",
    icon: Banknote
  }
];

export default function VendedorDashboard() {
  const [counts, setCounts] = useState({});
  const [empresa, setEmpresa] = useState(null);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarDados() {
      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser();

        if (authError || !user) {
          throw new Error("Usuário não autenticado.");
        }

        const { data, error } = await supabase
          .from("seller_applications")
          .select("business_name, status, created_at")
          .eq("user_id", user.id)
          .eq("status", "approved")
          .single();

        if (error) throw error;

        if (ativo) setEmpresa(data);
        const store = await supabase.from("stores").select("id").eq("seller_id", user.id).maybeSingle();
        if (!store.error && store.data) {
          const [products, requests] = await Promise.all([
            supabase.from("products").select("id", { head: true, count: "exact" })
              .eq("store_id", store.data.id).eq("status", "active").eq("moderation_status", "approved"),
            supabase.from("order_requests").select("id", { head: true, count: "exact" })
              .eq("store_id", store.data.id).eq("status", "pending")
          ]);
          if (ativo) setCounts({ "Produtos ativos": products.count, "Solicitações pendentes": requests.count });
        }

      } catch (error) {
        if (ativo) {
          setErro(
            "Não foi possível carregar os dados do vendedor."
          );
        }
      } finally {
        if (ativo) {
          setLoading(false);
        }
      }
    }

    carregarDados();

    return () => {
      ativo = false;
    };
  }, []);

  if (loading) {
    return <p>Carregando painel do vendedor...</p>;
  }

  if (erro || !empresa) {
    return (
      <p role="alert">
        {erro || "Cadastro comercial indisponível."}
      </p>
    );
  }

  return (
    <div className="seller-dashboard">

      <style jsx>{`
        .seller-dashboard {
          color: #082442;
          padding: 10px;
        }

        .dashboard-heading {
          margin-bottom: 28px;
        }

        .dashboard-heading h1 {
          font-size: 30px;
          margin: 0 0 10px;
        }

        .dashboard-heading p {
          color: #64748B;
          margin-bottom: 15px;
        }

        .approved-label {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          background: #DCFCE7;
          color: #166534;
          padding: 8px 12px;
          border-radius: 7px;
          font-size: 13px;
          font-weight: 600;
        }

        .indicators-grid {
          display: grid;
          grid-template-columns:
            repeat(4, minmax(0, 1fr));
          gap: 18px;
          margin-bottom: 25px;
        }

        .indicator-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 13px;
          padding: 22px;
        }

        .indicator-icon {
          width: 46px;
          height: 46px;
          background: #FFF0E0;
          color: #FF7900;
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 18px;
        }

        .indicator-title {
          display: block;
          color: #64748B;
          font-size: 14px;
          margin-bottom: 10px;
        }

        .indicator-value {
          display: block;
          font-size: 29px;
          font-weight: 800;
          margin-bottom: 8px;
        }

        .indicator-period {
          font-size: 12px;
          color: #94A3B8;
        }

        .dashboard-grid {
          display: grid;
          grid-template-columns: 1.5fr 1fr;
          gap: 20px;
          margin-bottom: 25px;
        }

        .dashboard-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 13px;
          padding: 25px;
        }

        .dashboard-card h2 {
          font-size: 19px;
          margin: 0 0 10px;
        }

        .dashboard-card p {
          color: #64748B;
          font-size: 14px;
          line-height: 1.6;
        }

        .empty-state {
          min-height: 210px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          gap: 12px;
          color: #94A3B8;
        }

        .empty-state strong {
          color: #64748B;
          font-size: 14px;
        }

        .empty-state p {
          max-width: 300px;
          margin: 0;
        }

        .setup-banner {
          background: #082442;
          color: white;
          padding: 30px;
          border-radius: 15px;
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 25px;
          margin-bottom: 25px;
        }

        .setup-banner h2 {
          color: white;
          font-size: 24px;
          margin: 0 0 12px;
        }

        .setup-banner p {
          color: #D6E0EA;
          line-height: 1.7;
          max-width: 600px;
        }

        .setup-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: #FF7900;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 15px 20px;
          font-weight: 700;
          margin-top: 15px;
        }

        .setup-button:disabled {
          opacity: 0.7;
          cursor: not-allowed;
        }

        .setup-icon {
          color: #FF7900;
          flex-shrink: 0;
        }

        .checklist {
          display: flex;
          flex-direction: column;
          gap: 15px;
          margin-top: 22px;
        }

        .checklist-item {
          display: flex;
          align-items: center;
          gap: 15px;
          padding: 15px;
          background: #F4F6F8;
          border-radius: 9px;
        }

        .checklist-icon {
          color: #FF7900;
          flex-shrink: 0;
        }

        .checklist-content {
          flex: 1;
        }

        .checklist-content strong {
          display: block;
          font-size: 14px;
          margin-bottom: 5px;
        }

        .checklist-content small {
          color: #64748B;
          line-height: 1.5;
        }

        .completed {
          color: #15803D;
          font-size: 12px;
          font-weight: 700;
        }

        .pending {
          color: #64748B;
          font-size: 12px;
          font-weight: 600;
        }

        @media (max-width: 1100px) {
          .indicators-grid {
            grid-template-columns:
              repeat(2, minmax(0, 1fr));
          }

          .dashboard-grid {
            grid-template-columns: 1fr;
          }
        }

        @media (max-width: 550px) {
          .seller-dashboard {
            padding: 0;
          }

          .dashboard-heading h1 {
            font-size: 25px;
          }

          .indicator-card {
            padding: 15px;
          }

          .indicator-value {
            font-size: 23px;
          }

          .dashboard-card {
            padding: 18px;
          }

          .setup-banner {
            padding: 22px;
          }

          .setup-icon {
            display: none;
          }

          .checklist-item {
            flex-wrap: wrap;
          }
        }
      `}</style>

      <div className="dashboard-heading">

        <h1>
          Bem-vindo, {empresa.business_name}!
        </h1>

        <p>
          Gerencie seu negócio e acompanhe
          seu desempenho na Alcance.
        </p>

        <span className="approved-label">
          <ShieldCheck size={17} />
          Vendedor aprovado
        </span>

      </div>

      <div className="indicators-grid">

        {indicadores.map(item => {
          const Icon = item.icon;

          return (
            <article
              className="indicator-card"
              key={item.titulo}
            >

              <div className="indicator-icon">
                <Icon size={24} />
              </div>

              <span className="indicator-title">
                {item.titulo}
              </span>

              <strong className="indicator-value">
                {counts[item.titulo] ?? item.valor}
              </strong>

              <span className="indicator-period">
                {item.titulo === "Solicitações pendentes" ? <Link href="/vendedor/solicitacoes">Ver solicitações</Link> : item.titulo === "Produtos ativos" ? <Link href="/vendedor/produtos">Ver produtos</Link> : "Disponível em breve"}
              </span>

            </article>
          );
        })}

      </div>

      <div className="dashboard-grid">

        <section className="dashboard-card">

          <h2>Desempenho de vendas</h2>

          <p>
            Acompanhe a evolução das suas vendas.
          </p>

          <div className="empty-state">

            <BarChart3
              size={60}
              strokeWidth={1.3}
            />

            <strong>
              Indicadores em breve
            </strong>

            <p>
              Os dados serão apresentados após
              a integração do módulo de vendas.
            </p>

          </div>

        </section>

        <section className="dashboard-card">

          <h2>Pedidos recentes</h2>

          <p>
            Acompanhe os pedidos da sua loja.
          </p>

          <div className="empty-state">

            <Package
              size={60}
              strokeWidth={1.3}
            />

            <strong>
              Módulo em desenvolvimento
            </strong>

            <p>
              Seus pedidos aparecerão aqui
              quando o sistema estiver disponível.
            </p>

          </div>

        </section>

      </div>

      <section className="setup-banner">

        <div>

          <h2>
            Prepare sua loja para vender
          </h2>

          <p>
            Personalize sua vitrine digital,
            cadastre seus produtos e prepare
            seu negócio para alcançar novos
            clientes em Barra da Estiva.
          </p>

          <Link href="/vendedor/minha-loja" className="setup-button">
            Configurar minha loja
            <ArrowRight size={19} />
          </Link>

        </div>

        <div className="setup-icon">
          <Store
            size={100}
            strokeWidth={1.3}
          />
        </div>

      </section>

      <section className="dashboard-card">

        <h2>Primeiros passos</h2>

        <p>
          Complete as etapas para preparar
          seu negócio na Alcance.
        </p>

        <div className="checklist">

          <div className="checklist-item">

            <ShieldCheck
              size={25}
              color="#15803D"
            />

            <div className="checklist-content">

              <strong>
                Cadastro de vendedor aprovado
              </strong>

              <small>
                Sua solicitação comercial
                foi aprovada.
              </small>

            </div>

            <span className="completed">
              Concluído
            </span>

          </div>

          <div className="checklist-item">

            <Store
              size={25}
              className="checklist-icon"
            />

            <div className="checklist-content">

              <strong>
                Configurar minha loja
              </strong>

              <small>
                Defina as informações
                comerciais da sua loja.
              </small>

            </div>

            <Link className="pending" href="/vendedor/minha-loja">Configurar loja</Link>

          </div>

          <div className="checklist-item">

            <Image
              size={25}
              className="checklist-icon"
            />

            <div className="checklist-content">

              <strong>
                Personalizar minha vitrine
              </strong>

              <small>
                Adicione sua logo e
                banner comercial.
              </small>

            </div>

            <Link className="pending" href="/vendedor/minha-loja">Personalizar loja</Link>

          </div>

          <div className="checklist-item">

            <PlusCircle
              size={25}
              className="checklist-icon"
            />

            <div className="checklist-content">

              <strong>
                Cadastrar meus produtos
              </strong>

              <small>
                Adicione produtos, preços,
                fotos e estoque.
              </small>

            </div>

            <Link className="pending" href="/vendedor/produtos">Abrir produtos</Link>

          </div>

          <div className="checklist-item">

            <ClipboardList
              size={25}
              className="checklist-icon"
            />

            <div className="checklist-content">

              <strong>
                Configurar operação comercial
              </strong>

              <small>
                Defina horários, entregas
                e opções de retirada.
              </small>

            </div>

            <Link className="pending" href="/vendedor/minha-loja">Configurar operação</Link>

          </div>

        </div>

      </section>

    </div>
  );
}
