"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { money, productPhotoBucket, signPhotos } from "../../../lib/catalog";
import { supabase } from "../../../lib/supabase";

const labels = {
  draft: "Rascunho", active: "Ativo", inactive: "Pausado", archived: "Arquivado",
  pending: "Aguardando revisão", approved: "Aprovado", rejected: "Reprovado", suspended: "Suspenso",
};
const imageTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

function ProductForm({ item, store, categories, subcategories, run, busy }) {
  const [category, setCategory] = useState(item?.category_id ?? "");
  const [subcategory, setSubcategory] = useState(item?.subcategory_id ?? "");

  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const name = form.get("name").trim();
    const slug = name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 90).replace(/-$/, "");
    const fields = {
      name, category_id: category, subcategory_id: subcategory || null,
      brand: form.get("brand").trim() || null, description: form.get("description").trim() || null,
      condition: form.get("condition"), delivery_enabled: form.has("delivery"), pickup_enabled: form.has("pickup"),
    };
    run(async () => {
      const operation = item
        ? supabase.from("products").update(fields).eq("id", item.id)
        : supabase.from("products").insert({ ...fields, store_id: store.id, slug: `${slug || "produto"}-${crypto.randomUUID()}` });
      const { data, error } = await operation.select("id").single();
      if (error) throw error;
      return data.id;
    }, "Produto salvo.");
  }

  return (
    <form className="card commerce-form" onSubmit={save}>
      <label>Nome<input name="name" minLength={3} maxLength={200} required defaultValue={item?.name} /></label>
      <label>Marca<input name="brand" maxLength={120} defaultValue={item?.brand ?? ""} /></label>
      <label>Categoria<select required value={category} onChange={(event) => {
        setCategory(event.target.value);
        setSubcategory("");
      }}>
        <option value="">Selecione</option>
        {categories.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>
      <label>Subcategoria<select value={subcategory} onChange={(event) => setSubcategory(event.target.value)}>
        <option value="">Sem subcategoria</option>
        {subcategories.filter((row) => row.category_id === category)
          .map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select></label>
      <label>Condição<select name="condition" defaultValue={item?.condition ?? "new"}>
        <option value="new">Novo</option><option value="used">Usado</option><option value="refurbished">Recondicionado</option>
      </select></label>
      <label>Descrição<textarea name="description" maxLength={3000} rows={3} defaultValue={item?.description ?? ""} /></label>
      <label className="commerce-check"><input type="checkbox" name="delivery" defaultChecked={item?.delivery_enabled ?? store.delivery_enabled} /> Entrega</label>
      <label className="commerce-check"><input type="checkbox" name="pickup" defaultChecked={item?.pickup_enabled ?? store.pickup_enabled} /> Retirada</label>
      <button type="submit" disabled={busy} className="btn-primary">Salvar produto</button>
    </form>
  );
}

function VariantForm({ productId, variant, run, busy }) {
  function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const price = Number(form.get("price"));
    const promotional = form.get("sale") ? Number(form.get("sale")) : null;
    const color = form.get("color").trim();
    const size = form.get("size").trim();
    const attributes = { ...variant?.attributes };
    delete attributes.Cor;
    delete attributes.Tamanho;
    if (color) attributes.Cor = color;
    if (size) attributes.Tamanho = size;
    const fields = {
      name: form.get("name").trim(), sku: form.get("sku").trim(),
      barcode: form.get("barcode").trim() || null, attributes, price,
      promotional_price: promotional, minimum_stock: Number(form.get("minimum")), active: form.has("active"),
    };
    run(async () => {
      if (promotional !== null && promotional >= price) throw new Error("O preço promocional deve ser menor que o preço normal.");
      const operation = variant
        ? supabase.from("product_variants").update(fields).eq("id", variant.id)
        : supabase.from("product_variants").insert({ ...fields, product_id: productId });
      const { error } = await operation.select("id").single();
      if (error?.code === "23505") throw new Error("Já existe uma variação com esse SKU neste produto.");
      if (error) throw error;
      if (!variant) event.target.reset();
    }, "Variação salva.");
  }

  return (
    <form className="card commerce-form" onSubmit={save}>
      <label>Nome da variação<input name="name" required maxLength={100} defaultValue={variant?.name ?? "Padrão"} /></label>
      <label>SKU<input name="sku" required maxLength={100} defaultValue={variant?.sku} /></label>
      <label>Código de barras<input name="barcode" maxLength={80} defaultValue={variant?.barcode ?? ""} /></label>
      <label>Cor<input name="color" maxLength={80} defaultValue={variant?.attributes?.Cor ?? ""} /></label>
      <label>Tamanho<input name="size" maxLength={80} defaultValue={variant?.attributes?.Tamanho ?? ""} /></label>
      <label>Preço (R$)<input type="number" name="price" required step="0.01" min="0.01" max="99999999" defaultValue={variant?.price} /></label>
      <label>Preço promocional (R$)<input type="number" name="sale" step="0.01" min="0.01" max="99999999" defaultValue={variant?.promotional_price ?? ""} /></label>
      <label>Alerta de estoque baixo<input type="number" name="minimum" step="1" min="0" max="2147483647" required defaultValue={variant?.minimum_stock ?? 0} /></label>
      <label className="commerce-check"><input type="checkbox" name="active" defaultChecked={variant?.active ?? true} /> Variação ativa</label>
      <button disabled={busy} className="btn-primary">Salvar variação</button>
    </form>
  );
}

function Variation({ item, run, busy, movements }) {
  function adjust(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    run(async () => {
      const { error } = await supabase.rpc("adjust_product_stock", {
        p_variant: item.id, p_expected: item.stock_quantity,
        p_stock: Number(form.get("stock")), p_reason: form.get("reason").trim(),
      });
      if (error) throw error;
      event.target.reset();
    }, "Estoque atualizado.");
  }

  return (
    <details className="commerce-details">
      <summary>{item.name} · {item.sku} · {money.format(item.promotional_price ?? item.price)} · {item.stock_quantity - item.reserved_quantity} disponíveis
        {item.stock_quantity - item.reserved_quantity <= item.minimum_stock && " · Estoque baixo"}</summary>
      <VariantForm key={JSON.stringify(item)} productId={item.product_id} variant={item} run={run} busy={busy} />
      <form className="card commerce-form" onSubmit={adjust}>
        <label>Novo estoque total<input key={item.stock_quantity} type="number" name="stock" min={item.reserved_quantity} max="2147483647" step="1" defaultValue={item.stock_quantity} required /></label>
        <label>Motivo<input name="reason" maxLength={500} required /></label>
        <button className="btn-primary" disabled={busy}>Ajustar estoque</button>
      </form>
      <h4>Movimentações recentes</h4>
      {movements.length === 0 ? <p>Nenhuma movimentação registrada.</p> : (
        <ul>{movements.map((movement) => (
          <li key={movement.id}>{new Date(movement.created_at).toLocaleString("pt-BR")} · {movement.stock_before} → {movement.stock_after} · {movement.reason}</li>
        ))}</ul>
      )}
    </details>
  );
}

export default function SellerProducts() {
  const [data, setData] = useState(null);
  const [detail, setDetail] = useState(null);
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState(null);
  const [detailError, setDetailError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        const results = await Promise.all([
          supabase.from("stores").select("id, name, delivery_enabled, pickup_enabled, status").eq("seller_id", userData.user.id).maybeSingle(),
          supabase.from("categories").select("id, name").eq("active", true).order("sort_order"),
          supabase.from("subcategories").select("id, name, category_id").eq("active", true).order("sort_order"),
        ]);
        const failure = results.find((result) => result.error);
        if (failure) throw failure.error;
        const [store, categories, subcategories] = results.map((result) => result.data);
        const products = store ? await supabase.from("products").select("*")
          .eq("store_id", store.id).order("created_at", { ascending: false }) : { data: [] };
        if (products.error) throw products.error;
        if (active) setData({ store, categories, subcategories, products: products.data });
      } catch {
        if (active) setNotice({ type: "error", message: "Não foi possível carregar os produtos da loja." });
      }
    }
    load();
    return () => { active = false; };
  }, [refresh]);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    async function loadDetail() {
      setDetailError(false);
      const [variants, images, movements] = await Promise.all([
        supabase.from("product_variants").select("*").eq("product_id", selected).order("sort_order"),
        supabase.from("product_images").select("*").eq("product_id", selected).order("sort_order"),
        supabase.from("inventory_movements").select("id, variant_id, stock_before, stock_after, reason, created_at, product_variants!inner(product_id)")
          .eq("product_variants.product_id", selected).order("created_at", { ascending: false }).limit(50),
      ]);
      if (variants.error || images.error || movements.error) {
        if (active) setDetailError(true);
        return;
      }
      const photos = await signPhotos(images.data.map((image) => image.storage_path));
      if (active) setDetail({ id: selected, variants: variants.data, images: images.data, movements: movements.data, photos });
    }
    loadDetail().catch(() => { if (active) setDetailError(true); });
    return () => { active = false; };
  }, [selected, refresh]);

  const run = useCallback(async (operation, message) => {
    setBusy(true);
    setNotice(null);
    try {
      const id = await operation();
      if (id) setSelected(id);
      setNotice({ type: "success", message });
    } catch (error) {
      setNotice({ type: "error", message: error.code && !["P0001", "42501"].includes(error.code)
        ? "Não foi possível concluir a alteração. Confira os dados informados." : (error.message ?? "Não foi possível concluir a alteração.") });
    } finally {
      setRefresh((current) => current + 1);
      setBusy(false);
    }
  }, []);

  function upload(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("photo");
    run(async () => {
      if (!file.size || file.size > 5 * 1024 * 1024 || !imageTypes[file.type]) {
        throw new Error("Selecione uma imagem JPG, PNG ou WebP de até 5 MB.");
      }
      const path = `${selected}/${crypto.randomUUID()}.${imageTypes[file.type]}`;
      const bucket = supabase.storage.from(productPhotoBucket);
      const { error: uploadError } = await bucket.upload(path, file);
      if (uploadError) throw uploadError;
      const { error } = await supabase.from("product_images").insert({
        product_id: selected, storage_path: path, mime_type: file.type, file_size: file.size,
        alt_text: form.get("alt").trim() || null, sort_order: detail.images.length,
      });
      if (error) {
        await bucket.remove([path]);
        throw error;
      }
      event.target.reset();
    }, "Foto adicionada.");
  }

  async function remove(image) {
    run(async () => {
      const { error } = await supabase.from("product_images").delete().eq("id", image.id).select("id").single();
      if (error) throw error;
      const { error: storageError } = await supabase.storage.from(productPhotoBucket).remove([image.storage_path]);
      if (storageError) throw new Error("A foto saiu da galeria, mas não foi possível limpar o arquivo do armazenamento.");
    }, "Foto removida.");
  }

  function workflow(action) {
    run(async () => {
      const { error } = await supabase.rpc("change_product_workflow", { p_product: selected, p_action: action });
      if (error) throw error;
    }, action === "submit" ? "Produto enviado para revisão." : "Produto pausado.");
  }

  const item = data?.products.find((row) => row.id === selected);
  const store = data?.store;
  return (
    <>
      <h1>Meus produtos e estoque</h1>
      {notice && <p role={notice.type === "error" ? "alert" : "status"} className="commerce-notice">{notice.message}</p>}
      {!data && !notice && <p role="status">Carregando produtos…</p>}
      {data && !store && <p>Configure sua loja em <Link href="/vendedor/minha-loja">Minha loja</Link> antes de cadastrar produtos.</p>}
      {store?.status === "suspended" && <p>A loja está suspensa. O cadastro e a edição de produtos estão indisponíveis.</p>}
      {store && store.status !== "suspended" && (
        <>
          <div className="commerce-actions">
            <label>Produto <select value={selected} disabled={busy} onChange={(event) => setSelected(event.target.value)}>
              <option value="">Novo produto</option>
              {data.products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
            </select></label>
            {selected && <button type="button" className="btn-primary" disabled={busy} onClick={() => setSelected("")}>Novo produto</button>}
          </div>
          <ProductForm key={item?.id ?? "new"} item={item} store={store} categories={data.categories}
            subcategories={data.subcategories} run={run} busy={busy} />
          {item && (
            <section>
              <p>{labels[item.status]}{item.status !== "draft" && ` · ${labels[item.moderation_status]}`}</p>
              {item.moderation_reason && <p>Motivo da revisão: {item.moderation_reason}</p>}
              <div className="commerce-actions">
                {item.moderation_status !== "suspended" && (item.status !== "active" || item.moderation_status === "rejected") &&
                  <button type="button" disabled={busy} className="btn-primary" onClick={() => workflow("submit")}>Enviar para revisão</button>}
                {item.status === "active" && <button type="button" disabled={busy} className="btn-primary" onClick={() => workflow("pause")}>Pausar produto</button>}
              </div>
            </section>
          )}
          {item && detailError && <p role="alert">Não foi possível carregar fotos, variações e movimentações.</p>}
          {item && !detailError && detail?.id !== item.id && <p role="status">Carregando detalhes do produto…</p>}
          {item && !detailError && detail?.id === item.id && (
            <>
              <h2>Fotos</h2>
              {detail.images.length > 0 && (
                <ul className="catalog-grid">
                  {detail.images.map((image) => (
                    <li className="card catalog-card-text" key={image.id}>
                      {detail.photos[image.storage_path] && <img className="seller-photo" src={detail.photos[image.storage_path]} alt={image.alt_text ?? item.name} width="240" height="170" />}
                      <button type="button" className="btn-primary" disabled={busy} onClick={() => remove(image)}>Remover foto</button>
                    </li>
                  ))}
                </ul>
              )}
              <form className="card commerce-form" onSubmit={upload}>
                <label>Imagem (até 5 MB)<input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
                <label>Descrição da imagem<input name="alt" maxLength={160} /></label>
                <button className="btn-primary" disabled={busy}>Adicionar foto</button>
              </form>
              <h2 id="estoque">Variações e estoque</h2>
              {detail.variants.map((variant) => (
                <Variation key={variant.id} item={variant} run={run} busy={busy} movements={detail.movements.filter((movement) => movement.variant_id === variant.id)} />
              ))}
              <h3>Nova variação</h3>
              <VariantForm key={item.id} productId={item.id} run={run} busy={busy} />
            </>
          )}
        </>
      )}
    </>
  );
}
