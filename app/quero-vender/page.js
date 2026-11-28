"use client";

import Link from "next/link";

import {
  Store,
  Users,
  Truck,
  ChartNoAxesCombined,
  ArrowRight,
  ClipboardList,
  ShieldCheck,
  ShoppingBag
} from "lucide-react";

const benefits = [
  {
    icon: Users,
    title: "Mais clientes",
    description:
      "Alcance novos consumidores de Barra da Estiva e aumente a visibilidade do seu negócio."
  },
  {
    icon: Store,
    title: "Sua própria loja digital",
    description:
      "Tenha uma vitrine online para apresentar seus produtos aos clientes."
  },
  {
    icon: Truck,
    title: "Entregas locais",
    description:
      "Conte com uma plataforma pensada para facilitar as compras e entregas na cidade."
  },
  {
    icon: ChartNoAxesCombined,
    title: "Gestão simplificada",
    description:
      "Gerencie seus produtos, acompanhe pedidos e organize suas vendas."
  }
];

const steps = [
  {
    icon: ClipboardList,
    title: "Faça seu cadastro",
    description:
      "Informe os dados do seu negócio utilizando CPF ou CNPJ."
  },
  {
    icon: ShieldCheck,
    title: "Aguarde a aprovação",
    description:
      "Nossa equipe analisará sua solicitação de cadastro."
  },
  {
    icon: ShoppingBag,
    title: "Comece a vender",
    description:
      "Após a aprovação, você poderá acessar o painel do vendedor quando estiver disponível."
  }
];

export default function QueroVender() {
  return (
    <main className="seller-landing">

      <style jsx>{`
        .seller-landing {
          background: #F4F6F8;
          min-height: 100vh;
          color: #082442;
        }

        .seller-nav {
          max-width: 1200px;
          margin: auto;
          padding: 24px;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .seller-logo {
          color: #FF7900;
          font-size: 34px;
          font-weight: 800;
          letter-spacing: -2px;
        }

        .seller-hero {
          background: #082442;
          color: white;
          padding: 20px 0 70px;
        }

        .hero-content {
          max-width: 1200px;
          margin: auto;
          padding: 50px 24px;
          display: grid;
          grid-template-columns: 1.4fr 1fr;
          gap: 50px;
          align-items: center;
        }

        .hero-label {
          display: inline-block;
          color: #FF7900;
          font-size: 14px;
          font-weight: 700;
          margin-bottom: 20px;
          letter-spacing: 1px;
        }

        .hero-content h1 {
          font-size: clamp(36px, 5vw, 60px);
          line-height: 1.12;
          margin: 0 0 24px;
          font-weight: 800;
        }

        .hero-content h1 span {
          color: #FF7900;
        }

        .hero-content p {
          color: #D6E0EA;
          font-size: 18px;
          line-height: 1.7;
          max-width: 600px;
          margin-bottom: 32px;
        }

        .seller-landing :global(.seller-button) {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 12px;
          background: #FF7900;
          color: white;
          padding: 17px 26px;
          border-radius: 10px;
          text-decoration: none;
          font-weight: 700;
          border: none;
          cursor: pointer;
          transition: background 0.2s;
        }

        .seller-landing :global(.seller-button:hover) {
          background: #E66D00;
          color: white;
        }

        .hero-illustration {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 300px;
          background: rgba(255,255,255,0.05);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 30px;
          color: #FF7900;
        }

        .seller-section {
          max-width: 1200px;
          margin: auto;
          padding: 65px 24px;
        }

        .section-heading {
          text-align: center;
          margin-bottom: 40px;
        }

        .section-heading h2 {
          font-size: 32px;
          margin-bottom: 12px;
        }

        .section-heading p {
          color: #64748B;
          line-height: 1.6;
        }

        .benefits-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 20px;
        }

        .benefit-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          padding: 28px;
        }

        .benefit-icon {
          width: 58px;
          height: 58px;
          border-radius: 12px;
          background: #FFF0E0;
          color: #FF7900;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 20px;
        }

        .benefit-card h3 {
          font-size: 18px;
          margin-bottom: 12px;
        }

        .benefit-card p {
          font-size: 15px;
          color: #64748B;
          line-height: 1.7;
        }

        .steps-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 25px;
        }

        .step-card {
          text-align: center;
          padding: 25px;
        }

        .step-icon {
          width: 75px;
          height: 75px;
          background: #082442;
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          margin: 0 auto 20px;
        }

        .step-card h3 {
          margin-bottom: 12px;
        }

        .step-card p {
          color: #64748B;
          line-height: 1.7;
        }

        .seller-cta {
          background: #082442;
          color: white;
          border-radius: 20px;
          padding: 50px 25px;
          text-align: center;
        }

        .seller-cta h2 {
          font-size: 32px;
          margin-bottom: 15px;
        }

        .seller-cta p {
          color: #D6E0EA;
          margin-bottom: 25px;
          line-height: 1.7;
        }

        .seller-footer {
          padding: 30px 20px;
          text-align: center;
          color: #64748B;
          font-size: 14px;
        }

        @media (max-width: 900px) {
          .benefits-grid {
            grid-template-columns: repeat(2, 1fr);
          }

          .hero-content {
            grid-template-columns: 1fr;
          }

          .hero-illustration {
            min-height: 200px;
          }
        }

        @media (max-width: 550px) {
          .benefits-grid,
          .steps-grid {
            grid-template-columns: 1fr;
          }

          .seller-section {
            padding: 40px 18px;
          }

          .hero-content {
            padding: 30px 20px;
          }

          .hero-illustration {
            display: none;
          }
        }
      `}</style>

      <section className="seller-hero">

        <nav className="seller-nav">

          <Link href="/">
            <span className="seller-logo">
              alcance.
            </span>
          </Link>

          <Link
            href="/"
            style={{
              color: "#FFFFFF",
              textDecoration: "none"
            }}
          >
            Voltar ao marketplace
          </Link>

        </nav>

        <div className="hero-content">

          <div>

            <span className="hero-label">
              SEJA UM VENDEDOR ALCANCE
            </span>

            <h1>
              Seu negócio mais perto de
              {" "}
              <span>novos clientes.</span>
            </h1>

            <p>
              Venda seus produtos na Alcance,
              o marketplace desenvolvido para
              conectar comerciantes e consumidores
              de Barra da Estiva.
            </p>

            <Link
              href="/quero-vender/cadastro"
              className="seller-button"
            >
              Quero começar a vender
              <ArrowRight size={20} />
            </Link>

          </div>

          <div className="hero-illustration">

            <Store
              size={180}
              strokeWidth={1.2}
            />

          </div>

        </div>

      </section>

      <section className="seller-section">

        <div className="section-heading">

          <h2>Por que vender na Alcance?</h2>

          <p>
            Uma plataforma pensada para fortalecer
            o comércio local.
          </p>

        </div>

        <div className="benefits-grid">

          {benefits.map((benefit) => {
            const Icon = benefit.icon;

            return (

              <article
                key={benefit.title}
                className="benefit-card"
              >

                <div className="benefit-icon">
                  <Icon size={28} />
                </div>

                <h3>{benefit.title}</h3>

                <p>{benefit.description}</p>

              </article>

            );
          })}

        </div>

      </section>

      <section
        className="seller-section"
        id="como-funciona"
      >

        <div className="section-heading">

          <h2>Como funciona?</h2>

          <p>
            Três etapas para fazer parte da Alcance.
          </p>

        </div>

        <div className="steps-grid">

          {steps.map((step, index) => {
            const Icon = step.icon;

            return (

              <article
                key={step.title}
                className="step-card"
              >

                <div className="step-icon">
                  <Icon size={32} />
                </div>

                <h3>
                  {index + 1}. {step.title}
                </h3>

                <p>{step.description}</p>

              </article>

            );
          })}

        </div>

      </section>

      <section className="seller-section">

        <div className="seller-cta">

          <h2>
            Faça parte do comércio digital
            de Barra da Estiva.
          </h2>

          <p>
            Aceitamos comerciantes e empreendedores
            com CPF ou CNPJ, mediante análise
            e aprovação cadastral.
          </p>

          <Link
            href="/quero-vender/cadastro"
            className="seller-button"
          >
            Quero me cadastrar
            <ArrowRight size={20} />
          </Link>

        </div>

      </section>

      <footer className="seller-footer">

        Alcance — Fortalecendo o comércio local
        de Barra da Estiva, Bahia.

      </footer>

    </main>
  );
}
