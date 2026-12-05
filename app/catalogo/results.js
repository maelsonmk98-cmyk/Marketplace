"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ProductGrid } from "../../components/Catalog";
import { searchCatalog, signPhotos } from "../../lib/catalog";
import { supabase } from "../../lib/supabase";

function pageHref(queryString, page) {
  const params = new URLSearchParams(queryString);
  params.set("pagina", page);
  return `/catalogo?${params}`;
}

export default function CatalogResults({ filters, queryString }) {
  const [categories, setCategories] = useState([]);
  const [categoriesError, setCategoriesError] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(false);
  const invalidPrices = filters.p_min !== null && filters.p_max !== null && filters.p_min > filters.p_max;

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      const { data, error } = await supabase.from("categories").select("name, slug")
        .eq("active", true).order("sort_order");
      if (!active) return;
      if (error) setCategoriesError(true);
      else setCategories(data);
    }

    async function loadResults() {
      try {
        const products = await searchCatalog(filters);
        const photos = await signPhotos(products.slice(0, 24).map((item) => item.storage_path));
        if (active) setResult({ products, photos });
      } catch {
        if (active) setError(true);
      }
    }

    loadCategories();
    if (!invalidPrices) loadResults();
    return () => { active = false; };
  }, [filters, invalidPrices]);

  return (
    <>
      <form className="card commerce-form" action="/catalogo">
        <label>Produto, loja ou marca<input name="q" maxLength={100} defaultValue={filters.p_query} /></label>
        <label>Categoria<select name="categoria" defaultValue={filters.p_category}>
          <option value="">Todas</option>
          {filters.p_category && !categories.some((category) => category.slug === filters.p_category) &&
            <option value={filters.p_category}>{filters.p_category}</option>}
          {categories.map((category) => <option key={category.slug} value={category.slug}>{category.name}</option>)}
        </select></label>
        <label>Preço mínimo (R$)<input name="min" type="number" min="0" max="999999999" step="0.01" defaultValue={filters.p_min ?? ""} /></label>
        <label>Preço máximo (R$)<input name="max" type="number" min="0" max="999999999" step="0.01" defaultValue={filters.p_max ?? ""} /></label>
        <label>Ordenar por<select name="ordem" defaultValue={filters.p_sort}>
          <option value="novidades">Mais recentes</option>
          <option value="menor-preco">Menor preço</option>
          <option value="maior-preco">Maior preço</option>
        </select></label>
        <label className="commerce-check"><input name="disponivel" value="1" type="checkbox" defaultChecked={filters.p_available} /> Em estoque</label>
        <label className="commerce-check"><input name="ofertas" value="1" type="checkbox" defaultChecked={filters.p_offers} /> Em oferta</label>
        <button className="btn-primary">Aplicar filtros</button>
      </form>
      {categoriesError && <p role="status">Não foi possível carregar a lista de categorias.</p>}
      {invalidPrices && <p role="alert">O preço máximo precisa ser igual ou maior que o mínimo.</p>}
      {!result && !error && !invalidPrices && <p role="status">Buscando produtos…</p>}
      {error && <p role="alert">Não foi possível carregar o catálogo. Atualize a página e tente novamente.</p>}
      {result && (result.products.length > 0 ? (
        <ProductGrid products={result.products.slice(0, 24)} photos={result.photos} />
      ) : <p className="card empty-state">Nenhum produto encontrado para esta busca.</p>)}
      {result && (filters.p_page > 1 || result.products.length > 24) && (
        <nav className="commerce-pagination" aria-label="Páginas do catálogo">
          {filters.p_page > 1 && <Link href={pageHref(queryString, filters.p_page - 1)}>← Anterior</Link>}
          <span>Página {filters.p_page}</span>
          {result.products.length > 24 && filters.p_page < 1000 &&
            <Link href={pageHref(queryString, filters.p_page + 1)}>Próxima →</Link>}
        </nav>
      )}
    </>
  );
}
