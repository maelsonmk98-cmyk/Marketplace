import {
  ShoppingBag,
  Search,
  MapPin,
  ShoppingCart,
  Truck,
  Store,
  Menu,
  ShieldCheck,
  PackageCheck
} from "lucide-react";

import Categories from "../components/Categories";
import UserMenu from "../components/UserMenu";

export default function Home() {
  return (
    <>
      <header className="header">
        <div className="container header-content">
          <div className="brand">
            <ShoppingBag size={38} />
            <span>Alcance</span>
          </div>

          <div className="location">
            <MapPin size={19} />
            Barra da Estiva - BA
          </div>

          <div className="search-bar">
            <input
              placeholder="Buscar produtos, lojas e marcas..."
              aria-label="Buscar produtos"
            />
            <button aria-label="Pesquisar">
              <Search size={23} />
            </button>
          </div>

                    <div className="header-actions">
            <UserMenu />
            <ShoppingCart size={25} />
          </div>
        </div>
      </header>

      <nav className="navigation">
        <div className="container nav-content">
          <a className="category-menu" href="#categorias">
            <Menu size={20} />
            Todas as categorias
          </a>
          <span>Ofertas do dia</span>
          <span>Lojas da cidade</span>
          <span>Mais vendidos</span>
          <span>Como funciona</span>
        </div>
      </nav>

      <main className="container">
        <section className="hero">
          <div className="hero-text">
            <span className="hero-label">
              SEU MARKETPLACE LOCAL
            </span>

            <h1>
              Compre no <strong>comércio local</strong>
              {" "}de Barra da Estiva
            </h1>

            <p>
              Diversas lojas da nossa cidade,
              com entrega no mesmo dia.
            </p>

            <a className="btn-primary" href="#categorias">
              Explorar categorias
            </a>
          </div>

          <div className="hero-art">
            <ShoppingBag size={150} strokeWidth={1.3} />
          </div>
        </section>

        <section className="benefits">
          <div className="card benefit">
            <Truck />
            <div>
              <strong>Entrega no mesmo dia</strong>
              <p>Compre e receba hoje</p>
            </div>
          </div>

          <div className="card benefit">
            <Store />
            <div>
              <strong>Comércio local</strong>
              <p>Lojas da nossa cidade</p>
            </div>
          </div>

          <div className="card benefit">
            <ShieldCheck />
            <div>
              <strong>Compra com confiança</strong>
              <p>Valorizando o comércio local</p>
            </div>
          </div>

          <div className="card benefit">
            <PackageCheck />
            <div>
              <strong>Retire na loja</strong>
              <p>Sem custo adicional</p>
            </div>
          </div>
        </section>

        <Categories />

        <section className="section">
          <h2>Ofertas da cidade</h2>

          <div className="card empty-state">
            <ShoppingBag size={48} />
            <h3>Em breve, novidades!</h3>
            <p>
              Estamos preparando as melhores ofertas
              do comércio de Barra da Estiva.
            </p>
          </div>
        </section>
      </main>

      <footer>
        <strong>Alcance</strong>
        <p>O comércio da sua cidade ao seu alcance.</p>
        <small>Barra da Estiva - BA</small>
      </footer>
    </>
  );
}
