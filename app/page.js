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
          <a className="brand" href="/" aria-label="Alcance, início">
            <ShoppingBag size={38} aria-hidden="true" />
            <span>Alcance</span>
          </a>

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
            <a href="/carrinho" aria-label="Meu carrinho"><ShoppingCart size={25} /></a>
          </div>
        </div>
      </header>

      <nav className="navigation">
        <div className="container nav-content">
          <a className="category-menu" href="#categorias">
            <Menu size={20} />
            Todas as categorias
          </a>
          <a href="#ofertas">Ofertas do dia</a>
          <a href="#lojas">Lojas da cidade</a>
          <a href="#mais-vendidos">Mais vendidos</a>
          <a href="#como-funciona">Como funciona</a>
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
              com possibilidade de entrega no mesmo dia.
            </p>

            <a className="btn-primary" href="#categorias">
              Explorar categorias
            </a>
          </div>

          <div className="hero-art">
            <ShoppingBag size={150} strokeWidth={1.3} />
          </div>
        </section>

        <section className="benefits" id="como-funciona">
          <div className="card benefit">
            <Truck />
            <div>
              <strong>Entrega no mesmo dia</strong>
              <p>Conforme disponibilidade</p>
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

        <section className="section" id="ofertas">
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
        <section className="section" id="lojas">
          <h2>Lojas da cidade</h2>
          <div className="card empty-state"><Store size={40} /><h3>Conheça o comércio local</h3><p>As lojas publicadas serão disponibilizadas no catálogo.</p></div>
        </section>
        <section className="section" id="mais-vendidos">
          <h2>Mais vendidos</h2>
          <div className="card empty-state"><PackageCheck size={40} /><p>Os destaques serão exibidos conforme as vendas reais.</p></div>
        </section>
        <section className="section" id="novidades">
          <h2>Novidades</h2>
          <div className="card empty-state"><ShoppingBag size={40} /><p>Acompanhe os próximos lançamentos dos comerciantes da cidade.</p></div>
        </section>
        <section className="card benefit" style={{marginBottom:24,flexWrap:"wrap"}}>
          <Store size={36} />
          <div style={{flex:1}}><h2>Venda na Alcance</h2><p>Faça parte do comércio digital de Barra da Estiva.</p></div>
          <a className="btn-primary" href="/quero-vender">Quero vender</a>
        </section>
      </main>

      <footer>
        <strong>Alcance</strong>
        <p>O comércio da sua cidade ao seu alcance.</p>
        <small>Barra da Estiva - BA</small><nav aria-label="Links do rodapé" style={{display:"flex",justifyContent:"center",gap:20,flexWrap:"wrap",marginTop:20}}><a href="#categorias">Categorias</a><a href="#ofertas">Ofertas</a><a href="#lojas">Lojas</a><a href="#como-funciona">Como funciona</a><a href="/login">Entrar</a><a href="/cadastro">Cadastrar</a></nav>
      </footer>
      <nav className="alcance-mobile-nav" aria-label="Navegação móvel"><a href="/"><ShoppingBag size={21}/>Início</a><a href="#categorias"><Menu size={21}/>Categorias</a><a href="#lojas"><Store size={21}/>Lojas</a><a href="/carrinho"><ShoppingCart size={21}/>Carrinho</a></nav>
    </>
  );
}
