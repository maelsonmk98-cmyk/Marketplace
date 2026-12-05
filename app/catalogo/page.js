import Link from "next/link";
import CatalogResults from "./results";

const sorts = ["novidades", "menor-preco", "maior-preco"];

function readPrice(value) {
  if (typeof value !== "string" || !/^\d{1,9}(?:[.,]\d{1,2})?$/.test(value)) return null;
  return Number(value.replace(",", "."));
}

export default async function CatalogPage({ searchParams }) {
  const query = await searchParams;
  const page = typeof query.pagina === "string" && /^\d{1,4}$/.test(query.pagina)
    ? Math.max(1, Math.min(1000, Number(query.pagina))) : 1;
  const filters = {
    p_query: typeof query.q === "string" ? query.q.slice(0, 100).trim() : "",
    p_category: typeof query.categoria === "string" ? query.categoria.slice(0, 100) : "",
    p_min: readPrice(query.min),
    p_max: readPrice(query.max),
    p_available: query.disponivel === "1",
    p_sort: sorts.includes(query.ordem) ? query.ordem : "novidades",
    p_page: page,
    p_offers: query.ofertas === "1",
  };
  const params = new URLSearchParams();
  for (const key of ["q", "categoria", "min", "max", "disponivel", "ordem", "ofertas"]) {
    if (typeof query[key] === "string") params.set(key, query[key].slice(0, 100));
  }
  params.delete("pagina");

  return (
    <main className="container section commerce-page">
      <Link className="commerce-back" href="/">← Início da Alcance</Link>
      <h1>Catálogo de Barra da Estiva</h1>
      <CatalogResults key={JSON.stringify(filters)} filters={filters} queryString={params.toString()} />
    </main>
  );
}
