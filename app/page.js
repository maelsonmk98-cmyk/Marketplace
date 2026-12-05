import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  LayoutGrid,
  MapPin,
  Search,
  ShoppingBag,
  Store,
} from "lucide-react";

import Categories from "../components/Categories";
import UserMenu from "../components/UserMenu";
import styles from "./home.module.css";

export const metadata = {
  title: "Alcance | Marketplace local de Barra da Estiva",
  description:
    "Encontre as categorias do comércio de Barra da Estiva e participe da vitrine local da Alcance.",
};

function Brand() {
  return (
    <Link className={styles.brand} href="/" aria-label="Alcance, início">
      <span className={styles.brandMark}><ShoppingBag size={22} aria-hidden="true" /></span>
      <span>Alcance<small>Marketplace local</small></span>
    </Link>
  );
}

export default function Home() {
  return (
    <div className={styles.home}>
      <a className={styles.skip} href="#conteudo">Ir para o conteúdo</a>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerRow}`}>
          <Brand />
          <form className={styles.search} action="/#categorias" method="get" role="search">
            <label className={styles.visuallyHidden} htmlFor="buscar-categoria">Buscar categorias</label>
            <input
              id="buscar-categoria"
              name="categoria"
              type="search"
              placeholder="Buscar categorias do comércio local"
              maxLength={100}
            />
            <button type="submit" aria-label="Buscar"><Search size={21} aria-hidden="true" /></button>
          </form>
          <div className={styles.account}><UserMenu /></div>
        </div>
        <div className={styles.navBar}>
          <div className={`${styles.shell} ${styles.navRow}`}>
            <span className={styles.location}>
              <MapPin size={17} aria-hidden="true" /> Barra da Estiva, BA
            </span>
            <nav className={styles.nav} aria-label="Navegação principal">
              <a className={styles.navCategory} href="#categorias">
                <LayoutGrid size={17} aria-hidden="true" /> Categorias
              </a>
              <a href="#lojas">Lojas locais</a>
              <Link href="/quero-vender">Quero vender</Link>
            </nav>
          </div>
        </div>
      </header>

      <main className={styles.shell} id="conteudo">
        <section className={styles.hero} aria-labelledby="titulo-inicial">
          <div className={styles.heroText}>
            <p className={styles.eyebrow}><MapPin size={16} aria-hidden="true" /> Barra da Estiva, Bahia</p>
            <h1 id="titulo-inicial">O marketplace do comércio local</h1>
            <p>Uma vitrine para descobrir o que a nossa cidade oferece e conectar quem compra a quem vende por perto.</p>
            <a className={styles.primary} href="#categorias">
              Explorar categorias <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className={styles.heroImage}>
            <Image
              src="/vitrine/compras-locais.webp"
              alt=""
              fill
              preload
              sizes="(max-width: 650px) 100vw, (max-width: 1250px) 47vw, 570px"
            />
          </div>
        </section>

        <Suspense fallback={
          <section id="categorias" className={styles.catalog} aria-labelledby="titulo-categorias">
            <div className={styles.sectionHeader}><h2 id="titulo-categorias">Compre por categoria</h2></div>
            <p className={styles.notice} role="status">Carregando categorias…</p>
          </section>
        }>
          <Categories />
        </Suspense>

        <section id="lojas" className={styles.local} aria-labelledby="titulo-lojas">
          <div className={styles.sectionHeader}>
            <h2 id="titulo-lojas">Lojas de Barra da Estiva</h2>
          </div>
          <div className={styles.storeNotice}>
            <span className={styles.storeIcon}><Building2 size={25} aria-hidden="true" /></span>
            <div>
              <h3>A vitrine das lojas está chegando</h3>
              <p>As primeiras lojas e seus produtos aparecerão aqui quando o catálogo estiver disponível.</p>
            </div>
            <Link href="/quero-vender" className={styles.secondary}>
              <Store size={18} aria-hidden="true" /> Cadastrar minha loja
            </Link>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.shell} ${styles.footerRow}`}>
          <Brand />
          <nav aria-label="Navegação do rodapé">
            <a href="#categorias">Categorias</a>
            <a href="#lojas">Lojas locais</a>
            <Link href="/quero-vender">Quero vender</Link>
          </nav>
          <span><MapPin size={16} aria-hidden="true" /> Barra da Estiva, Bahia</span>
        </div>
      </footer>
    </div>
  );
}
