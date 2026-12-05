import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Compass,
  MapPin,
  ShoppingBag,
  Store,
  Tag,
} from "lucide-react";

import Categories from "../components/Categories";
import UserMenu from "../components/UserMenu";
import styles from "./home.module.css";

export const metadata = {
  title: "Alcance | Comércio local em Barra da Estiva",
  description:
    "Explore as categorias da Alcance e conheça a vitrine digital do comércio local de Barra da Estiva, Bahia.",
};

function Brand() {
  return (
    <Link className={styles.brand} href="/" aria-label="Alcance, início">
      <span className={styles.brandMark}><ShoppingBag size={22} aria-hidden="true" /></span>
      Alcance
    </Link>
  );
}

const steps = [
  {
    icon: Compass,
    title: "Explore as categorias",
    text: "Veja os segmentos que já fazem parte da Alcance.",
  },
  {
    icon: Store,
    title: "Conheça o comércio local",
    text: "A vitrine de lojas e produtos está sendo preparada para Barra da Estiva.",
  },
  {
    icon: Tag,
    title: "Cadastre sua loja",
    text: "Se você vende na cidade, envie seu cadastro comercial pelo site.",
  },
];

export default function Home() {
  return (
    <div className={styles.home}>
      <a className={styles.skip} href="#conteudo">Ir para o conteúdo</a>
      <header className={styles.header}>
        <div className={`${styles.shell} ${styles.headerRow}`}>
          <Brand />
          <span className={styles.location}>
            <MapPin size={16} aria-hidden="true" /> Barra da Estiva, BA
          </span>
          <nav className={styles.nav} aria-label="Navegação principal">
            <a href="#categorias">Categorias</a>
            <a href="#como-funciona">Como funciona</a>
            <Link href="/quero-vender">Quero vender</Link>
          </nav>
          <div className={styles.account}><UserMenu /></div>
        </div>
      </header>

      <main className={styles.shell} id="conteudo">
        <section className={styles.hero} aria-labelledby="titulo-inicial">
          <div className={styles.heroText}>
            <p className={styles.eyebrow}><MapPin size={16} aria-hidden="true" /> Feito para Barra da Estiva</p>
            <h1 id="titulo-inicial">O comércio da cidade <em>ao seu alcance.</em></h1>
            <p>Conheça as categorias da nossa vitrine e acompanhe a chegada das lojas locais à Alcance.</p>
            <a className={styles.primary} href="#categorias">
              Explorar categorias <ArrowRight size={18} aria-hidden="true" />
            </a>
          </div>
          <div className={styles.heroImage}>
            <Image
              src="/vitrine/mercado-local.webp"
              alt="Comerciante arrumando frutas em uma banca de mercado"
              fill
              preload
              sizes="(max-width: 700px) 100vw, (max-width: 1200px) 54vw, 650px"
            />
          </div>
        </section>

        <Categories />

        <section id="como-funciona" className={styles.about} aria-labelledby="titulo-como-funciona">
          <h2 id="titulo-como-funciona">Como funciona a Alcance</h2>
          <div className={styles.steps}>
            {steps.map(({ icon: Icon, title, text }) => (
              <article key={title} className={styles.step}>
                <Icon size={24} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className={styles.seller} aria-labelledby="titulo-vender">
          <Store size={28} aria-hidden="true" />
          <div>
            <h2 id="titulo-vender">Tem uma loja em Barra da Estiva?</h2>
            <p>Cadastre seu negócio para participar da vitrine da cidade.</p>
          </div>
          <Link href="/quero-vender" className={styles.secondary}>
            Quero vender <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={`${styles.shell} ${styles.footerRow}`}>
          <Brand />
          <nav aria-label="Navegação do rodapé">
            <a href="#categorias">Categorias</a>
            <a href="#como-funciona">Como funciona</a>
            <Link href="/quero-vender">Quero vender</Link>
          </nav>
          <span><MapPin size={16} aria-hidden="true" /> Barra da Estiva, Bahia</span>
        </div>
      </footer>
    </div>
  );
}
