"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, PackageSearch } from "lucide-react";
import { supabase } from "../lib/supabase";
import { getCategoryIcon } from "../lib/categoryIcons";
import styles from "../app/home.module.css";

function normalizeSearch(value) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const params = useSearchParams();
  const query = (params.get("categoria") ?? "").slice(0, 100);
  const selected = params.get("segmento");
  const [status, setStatus] = useState("loading");
  const [request, setRequest] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const { data, error } = await supabase
          .from("categories")
          .select("id, name, icon")
          .eq("active", true)
          .order("sort_order")
          .order("name")
          .abortSignal(controller.signal);

        if (error) throw error;
        if (controller.signal.aborted) return;
        setCategories(data ?? []);
        setStatus("ready");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    }

    loadCategories();
    return () => controller.abort();
  }, [request]);

  const term = normalizeSearch(query);
  const visible = categories.filter((category) => normalizeSearch(category.name).includes(term));
  const active = categories.find((category) => category.id === selected);

  function retry() {
    setStatus("loading");
    setRequest((value) => value + 1);
  }

  return (
    <section id="categorias" className={styles.catalog} aria-labelledby="titulo-categorias">
      <div className={styles.sectionHeader}>
        <h2 id="titulo-categorias">Compre por categoria</h2>
        {(term || active) && <Link href="/#categorias" className={styles.textLink}>Ver todas</Link>}
      </div>

      {status === "loading" && <p className={styles.notice} role="status">Carregando categorias…</p>}

      {status === "error" && (
        <div className={styles.notice}>
          <p role="alert">Não foi possível carregar as categorias.</p>
          <button className={styles.textButton} type="button" onClick={retry}>Tentar novamente</button>
        </div>
      )}

      {status === "ready" && (
        <>
          <p className={visible.length ? styles.visuallyHidden : styles.notice} role="status">
            {categories.length === 0 ? "Nenhuma categoria disponível." :
              visible.length ? `${visible.length} categorias encontradas.` :
              "Nenhuma categoria corresponde à busca."}
          </p>
          {visible.length > 0 && (
            <ul className={styles.categoryGrid}>
              {visible.map((category) => {
                const Icon = getCategoryIcon(category.icon);
                return (
                  <li key={category.id}>
                    <Link
                      className={styles.categoryCard}
                      href={{
                        pathname: "/",
                        query: { ...(query ? { categoria: query } : {}), segmento: category.id },
                        hash: "resultado-categoria",
                      }}
                      aria-current={active?.id === category.id ? "true" : undefined}
                    >
                      <span className={styles.categoryIcon}><Icon size={23} aria-hidden="true" /></span>
                      <span>{category.name}</span>
                      <ArrowRight className={styles.categoryArrow} size={16} aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
          {active && (
            <div id="resultado-categoria" className={styles.categoryResult} aria-live="polite">
              <PackageSearch size={24} aria-hidden="true" />
              <div>
                <h3>{active.name}</h3>
                <p>Os produtos deste segmento ficarão disponíveis quando o catálogo local for publicado.</p>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
