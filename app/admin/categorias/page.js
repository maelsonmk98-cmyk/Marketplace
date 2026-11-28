"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const initialForm = {
  name: "",
  slug: "",
  icon: "grid",
  sort_order: 0,
  active: true,
};

export default function CategoriasAdmin() {
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [authorized, setAuthorized] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");

  async function loadCategories() {
    setLoading(true);

    const { data, error } = await supabase
      .from("categories")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true });

    if (error) {
      setMessage(error.message);
    } else {
      setCategories(data || []);
    }

    setLoading(false);
  }

  useEffect(() => {
    async function initialize() {
      const { data, error } = await supabase.rpc("is_admin");

      if (error || data !== true) {
        window.location.replace("/");
        return;
      }

      setAuthorized(true);
      await loadCategories();
    }

    initialize();
  }, []);

  function generateSlug(value) {
    return value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function newCategory() {
    setEditing(null);
    setForm({
      ...initialForm,
      sort_order:
        Math.max(0, ...categories.map(c => c.sort_order || 0)) + 1,
    });
    setMessage("");
    setShowForm(true);
  }

  function editCategory(category) {
    setEditing(category.id);
    setForm({
      name: category.name,
      slug: category.slug,
      icon: category.icon || "grid",
      sort_order: category.sort_order || 0,
      active: category.active,
    });
    setMessage("");
    setShowForm(true);
  }

  async function saveCategory(event) {
    event.preventDefault();
    if (saving) return;

    const payload = {
      ...form,
      name: form.name.trim(),
      slug: generateSlug(form.slug || form.name),
      sort_order: Number(form.sort_order),
    };

    if (!payload.name || !payload.slug) {
      setMessage("Preencha o nome e o identificador.");
      return;
    }

    setSaving(true);
    setMessage("");

    const query = editing
      ? supabase
          .from("categories")
          .update(payload)
          .eq("id", editing)
      : supabase
          .from("categories")
          .insert(payload);

    const { error } = await query.select("id").single();

    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setShowForm(false);
    setMessage("Categoria salva com sucesso!");
    await loadCategories();
  }

  async function toggleCategory(category) {
    const action = category.active ? "desativar" : "ativar";

    if (!window.confirm(`Deseja ${action} esta categoria?`)) {
      return;
    }

    const { error } = await supabase
      .from("categories")
      .update({ active: !category.active })
      .eq("id", category.id)
      .select("id")
      .single();

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Status atualizado com sucesso!");
    await loadCategories();
  }

  const filtered = categories.filter(category => {
    const matchesSearch = category.name
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesStatus =
      status === "all" ||
      (status === "active" && category.active) ||
      (status === "inactive" && !category.active);

    return matchesSearch && matchesStatus;
  });

  const activeCount = categories.filter(c => c.active).length;

  if (!authorized) {
    return <p>Verificando permissões...</p>;
  }

  return (
    <div className="cat-admin">
      <div className="cat-heading">
        <div>
          <h1>Gerenciamento de categorias</h1>
          <p>Organize as categorias do marketplace Alcance.</p>
        </div>

        <button className="cat-primary" onClick={newCategory}>
          + Nova categoria
        </button>
      </div>

      <div className="cat-stats">
        <div className="cat-card">
          <span>Total de categorias</span>
          <strong>{categories.length}</strong>
        </div>

        <div className="cat-card">
          <span>Categorias ativas</span>
          <strong>{activeCount}</strong>
        </div>

        <div className="cat-card">
          <span>Categorias inativas</span>
          <strong>{categories.length - activeCount}</strong>
        </div>
      </div>

      {message && (
        <p className="cat-message" role="status">{message}</p>
      )}

      {showForm && (
        <form className="cat-form" onSubmit={saveCategory}>
          <h2>{editing ? "Editar categoria" : "Nova categoria"}</h2>

          <label>Nome da categoria</label>
          <input
            required
            value={form.name}
            onChange={e => setForm({
              ...form,
              name: e.target.value,
              slug: editing
                ? form.slug
                : generateSlug(e.target.value),
            })}
          />

          <label>Identificador (slug)</label>
          <input
            required
            value={form.slug}
            onChange={e => setForm({
              ...form,
              slug: e.target.value,
            })}
          />

          <label>Ícone</label>
          <input
            value={form.icon}
            onChange={e => setForm({
              ...form,
              icon: e.target.value,
            })}
          />

          <label>Ordem de exibição</label>
          <input
            type="number"
            min="0"
            step="1"
            required
            value={form.sort_order}
            onChange={e => setForm({
              ...form,
              sort_order: e.target.value,
            })}
          />

          <label className="cat-checkbox">
            <input
              type="checkbox"
              checked={form.active}
              onChange={e => setForm({
                ...form,
                active: e.target.checked,
              })}
            />
            Categoria ativa
          </label>

          <div className="cat-actions">
            <button
              type="button"
              className="cat-secondary"
              onClick={() => setShowForm(false)}
              disabled={saving}
            >
              Cancelar
            </button>

            <button
              className="cat-primary"
              type="submit"
              disabled={saving}
            >
              {saving ? "Salvando..." : "Salvar categoria"}
            </button>
          </div>
        </form>
      )}

      <div className="cat-table-card">
        <div className="cat-filters">
          <input
            placeholder="Pesquisar categoria..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <select
            value={status}
            onChange={e => setStatus(e.target.value)}
          >
            <option value="all">Todos os status</option>
            <option value="active">Ativas</option>
            <option value="inactive">Inativas</option>
          </select>

          <button
            className="cat-secondary"
            onClick={loadCategories}
          >
            Atualizar
          </button>
        </div>

        {loading ? (
          <p className="cat-empty">Carregando categorias...</p>
        ) : (
          <div className="cat-table-scroll">
            <table className="cat-table">
              <thead>
                <tr>
                  <th>Categoria</th>
                  <th>Identificador</th>
                  <th>Ícone</th>
                  <th>Ordem</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map(category => (
                  <tr key={category.id}>
                    <td><strong>{category.name}</strong></td>
                    <td>{category.slug}</td>
                    <td>{category.icon}</td>
                    <td>{category.sort_order}</td>
                    <td>
                      <span className={
                        category.active
                          ? "cat-active"
                          : "cat-inactive"
                      }>
                        {category.active ? "Ativa" : "Inativa"}
                      </span>
                    </td>
                    <td>
                      <div className="cat-actions">
                        <button
                          className="cat-secondary"
                          onClick={() => editCategory(category)}
                        >
                          Editar
                        </button>

                        <button
                          className={
                            category.active
                              ? "cat-danger"
                              : "cat-secondary"
                          }
                          onClick={() => toggleCategory(category)}
                        >
                          {category.active ? "Desativar" : "Ativar"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filtered.length === 0 && (
              <p className="cat-empty">
                Nenhuma categoria encontrada.
              </p>
            )}
          </div>
        )}

        <p className="cat-footer">
          Exibindo {filtered.length} de {categories.length} categorias.
        </p>
      </div>
    </div>
  );
}
