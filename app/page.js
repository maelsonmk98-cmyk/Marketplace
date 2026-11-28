import {
  ShoppingBag,
  Search,
  MapPin,
  ShoppingCart,
  User,
  Truck,
  Store,
  Smartphone,
  Shirt,
  Laptop,
  Sofa,
  Heart,
  PawPrint,
  Menu,
  ShieldCheck,
  PackageCheck
} from "lucide-react";

const categories = [
  { name: "Celulares", icon: Smartphone },
  { name: "Moda", icon: Shirt },
  { name: "Informática", icon: Laptop },
  { name: "Casa e decoração", icon: Sofa },
  { name: "Beleza", icon: Heart },
  { name: "Pet Shop", icon: PawPrint }
];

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
            <User size={25} />
            <ShoppingCart size={25} />
          </div>
        </div>
      </header>

      <nav className="navigation">
        <div className="container nav-content">
          <span className="category-menu">
            <Menu size={20} />
            Todas as categorias
          </span>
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

        <section id="categorias" className="section">
          <h2>Categorias</h2>

          <div className="categories">
            {categories.map(({ name, icon: Icon }) => (
              <div className="card category" key={name}>
                <Icon size={32} />
                <span>{name}</span>
              </div>
            ))}
          </div>
        </section>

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
