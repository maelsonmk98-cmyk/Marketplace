import { supabase } from "./supabase";

export const productPhotoBucket = "product-photos";
export const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export async function signPhotos(paths) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return {};
  const { data } = await supabase.storage.from(productPhotoBucket).createSignedUrls(unique, 900);
  return Object.fromEntries((data || []).filter((photo) => photo.signedUrl)
    .map((photo) => [photo.path, photo.signedUrl]));
}

export async function searchCatalog(filters) {
  const { data, error } = await supabase.rpc("catalog_search", filters);
  if (error) throw error;
  return data;
}

export async function getProduct(id) {
  const { data, error } = await supabase.rpc("catalog_product", { p_id: id });
  if (error) throw error;
  return data;
}
