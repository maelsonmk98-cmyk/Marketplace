"use client";

import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { supabase } from "../lib/supabase";
import { getCategoryIcon } from "../lib/categoryIcons";
import styles from "../app/home.module.css";

function normalizeSearch(value) {
  return value.trim().normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

export default function Categories() {
  const [categories, setCategories] = useState([]);
  const [query, setQuery] = useState("");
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

  function retry() {
    setStatus("loading");
    setRequest((value) => value + 1);
  }

  return (
    <section id="categorias" className={styles.catalog} aria-labelledby="titulo-categorias">
      <div className={styles.sectionHeader}>
        <div>
          <h2 id="titulo-categorias">Explore as categorias</h2>
          <p>Encontre os segmentos do comércio da cidade.</p>
        </div>
        <label className={styles.search}>
          <Search size={19} aria-hidden="true" />
          <span className={styles.visuallyHidden}>Buscar categorias</span>
          <input
            type="search"
            placeholder="Buscar categorias"
            autoComplete="off"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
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
                  <li className={styles.categoryCard} key={category.id}>
                    <span className={styles.categoryIcon}><Icon size={25} aria-hidden="true" /></span>
                    {category.name}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
