"use client";

import { useEffect, useState } from "react";

import {
  Store,
  Image as ImageIcon,
  MapPin,
  Phone,
  Save,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const statusLabels = {
  draft: "Em configuração",
  active: "Ativa",
  inactive: "Inativa",
  suspended: "Suspensa"
};

export default function MinhaLoja() {
  const [loja, setLoja] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarLoja() {
      try {
        const {
          data: storeId,
          error: createError
        } = await supabase.rpc("create_my_store");

        if (createError) throw createError;

        const { data, error } = await supabase
          .from("stores")
          .select("*")
          .eq("id", storeId)
          .single();

        if (error) throw error;

        const {
          data: listaCategorias,
          error: categoryError
        } = await supabase
          .from("categories")
          .select("id, name, active")
          .order("name");

        if (categoryError) throw categoryError;

        if (ativo) {
          setLoja(data);
          setCategorias(
            (listaCategorias || []).filter(
              item =>
                item.active ||
                item.id === data.category_id
            )
          );
        }

      } catch (error) {
        if (ativo) {
          setErro(
            error.message ||
            "Não foi possível carregar sua loja."
          );
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }

    carregarLoja();

    return () => {
      ativo = false;
    };
  }, []);

  function alterarCampo(campo, valor) {
    setLoja(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setSucesso("");
  }

  async function salvarLoja(event) {
    event.preventDefault();

    setErro("");
    setSucesso("");

    if (!loja.name?.trim()) {
      setErro("Informe o nome da loja.");
      return;
    }

    if (!loja.category_id) {
      setErro("Selecione uma categoria.");
      return;
    }

    if (loja.status === "suspended") {
      setErro("Sua loja está suspensa.");
      return;
    }

    setSalvando(true);

    try {
      const { data, error } = await supabase
        .from("stores")
        .update({
          name: loja.name.trim(),
          description: loja.description,
          category_id: loja.category_id,
          phone: loja.phone,
          whatsapp: loja.whatsapp,
          instagram: loja.instagram,
          address: loja.address,
          address_number: loja.address_number,
          complement: loja.complement,
          neighborhood: loja.neighborhood,
          postal_code: loja.postal_code,
          has_physical_store:
            loja.has_physical_store
        })
        .eq("id", loja.id)
        .select()
        .single();

      if (error) throw error;

      setLoja(data);
      setSucesso(
        "Informações salvas com sucesso!"
      );

    } catch (error) {
      setErro(
        error.message ||
        "Não foi possível salvar sua loja."
      );
    } finally {
      setSalvando(false);
    }
  }

  if (loading) {
    return <p>Carregando sua loja...</p>;
  }

  if (!loja) {
    return (
      <p role="alert">
        {erro || "Loja não encontrada."}
      </p>
    );
  }

  const bloqueado =
    salvando || loja.status === "suspended";

  return (
    <div className="my-store">

      <style jsx>{`
        .my-store {
          color: #082442;
          padding: 10px;
          max-width: 1200px;
          margin: auto;
        }

        .store-heading {
          margin-bottom: 25px;
        }

        .store-heading h1 {
          font-size: 30px;
          margin: 0 0 10px;
        }

        .store-heading p {
          color: #64748B;
        }

        .store-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 25px;
          margin-bottom: 22px;
        }

        .store-banner {
          height: 190px;
          border-radius: 10px;
          background: #E8EDF3;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 12px;
          color: #64748B;
          overflow: hidden;
        }

        .store-banner img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .store-identity {
          display: flex;
          align-items: center;
          gap: 20px;
          margin-top: 20px;
        }

        .store-logo {
          width: 85px;
          height: 85px;
          background: #082442;
          color: white;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 30px;
          font-weight: 800;
          overflow: hidden;
          flex-shrink: 0;
        }

        .store-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .store-identity h2 {
          margin: 0 0 8px;
        }

        .store-identity p {
          color: #64748B;
          font-size: 14px;
          margin: 0 0 10px;
        }

        .store-status {
          display: inline-block;
          background: #FFF0E0;
          color: #B45309;
          padding: 7px 12px;
          border-radius: 6px;
          font-size: 12px;
          font-weight: 700;
        }

        .section-title {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 22px;
        }

        .section-title h2 {
          font-size: 20px;
          margin: 0;
        }

        .section-icon {
          color: #FF7900;
        }

        .form-grid {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 20px;
        }

        .form-field {
          display: flex;
          flex-direction: column;
          gap: 9px;
          min-width: 0;
        }

        .full-width {
          grid-column: 1 / -1;
        }

        .form-field label {
          font-size: 14px;
          font-weight: 600;
        }

        .form-field input,
        .form-field select,
        .form-field textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 13px;
          font-size: 14px;
          color: #082442;
          background: white;
          outline: none;
        }

        .form-field input:focus,
        .form-field select:focus,
        .form-field textarea:focus {
          border-color: #FF7900;
        }

        .form-field textarea {
          min-height: 120px;
          resize: vertical;
        }

        .form-field input:disabled,
        .form-field select:disabled,
        .form-field textarea:disabled {
          background: #F4F6F8;
        }

        .checkbox-field {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          margin-top: 20px;
        }

        .checkbox-field input {
          width: 18px;
          height: 18px;
          accent-color: #FF7900;
        }

        .store-note {
          color: #64748B;
          font-size: 13px;
          line-height: 1.6;
          margin-top: 18px;
        }

        .save-area {
          display: flex;
          justify-content: flex-end;
        }

        .save-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: #FF7900;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 15px 24px;
          font-weight: 700;
          cursor: pointer;
        }

        .save-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .message {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
          font-size: 14px;
        }

        .success-message {
          background: #DCFCE7;
          color: #166534;
        }

        .error-message {
          background: #FEE2E2;
          color: #991B1B;
        }

        @media (max-width: 650px) {
          .my-store {
            padding: 0;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .store-card {
            padding: 18px;
          }

          .store-banner {
            height: 140px;
          }

          .store-heading h1 {
            font-size: 25px;
          }

          .save-button {
            width: 100%;
          }
        }
      `}</style>

      <div className="store-heading">
        <h1>Minha loja</h1>

        <p>
          Gerencie as informações comerciais
          da sua loja na Alcance.
        </p>
      </div>

      <section className="store-card">

        <div className="store-banner">

          {loja.banner_url ? (
            <img
              src={loja.banner_url}
              alt="Banner da loja"
            />
          ) : (
            <>
              <ImageIcon size={38} />
              <span>Banner da loja</span>
            </>
          )}

        </div>

        <div className="store-identity">

          <div className="store-logo">

            {loja.logo_url ? (
              <img
                src={loja.logo_url}
                alt="Logo da loja"
              />
            ) : (
              loja.name
                ?.substring(0, 2)
                .toUpperCase() || "AL"
            )}

          </div>

          <div>
            <h2>{loja.name}</h2>

            <p>Barra da Estiva - BA</p>

            <span className="store-status">
              {statusLabels[loja.status] ||
                loja.status}
            </span>
          </div>

        </div>

        <p className="store-note">
          O envio de logo e banner será
          disponibilizado na próxima etapa.
        </p>

      </section>

      <form onSubmit={salvarLoja}>

        <section className="store-card">

          <div className="section-title">
            <Store
              size={24}
              className="section-icon"
            />
            <h2>Informações comerciais</h2>
          </div>

          <div className="form-grid">

            <div className="form-field">
              <label htmlFor="name">
                Nome da loja *
              </label>

              <input
                id="name"
                value={loja.name || ""}
                onChange={e =>
                  alterarCampo(
                    "name",
                    e.target.value
                  )
                }
                maxLength={100}
                required
                disabled={bloqueado}
              />
            </div>

            <div className="form-field">
              <label htmlFor="category">
                Categoria principal *
              </label>

              <select
                id="category"
                value={loja.category_id || ""}
                onChange={e =>
                  alterarCampo(
                    "category_id",
                    e.target.value
                  )
                }
                required
                disabled={bloqueado}
              >
                <option value="">
                  Selecione uma categoria
                </option>

                {categorias.map(categoria => (
                  <option
                    key={categoria.id}
                    value={categoria.id}
                    disabled={!categoria.active}
                  >
                    {categoria.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field full-width">
              <label htmlFor="description">
                Descrição da loja
              </label>

              <textarea
                id="description"
                value={loja.description || ""}
                placeholder="Apresente sua loja aos clientes..."
                maxLength={2000}
                disabled={bloqueado}
                onChange={e =>
                  alterarCampo(
                    "description",
                    e.target.value
                  )
                }
              />
            </div>

          </div>

        </section>

        <section className="store-card">

          <div className="section-title">
            <Phone
              size={24}
              className="section-icon"
            />
            <h2>Contatos comerciais</h2>
          </div>

          <div className="form-grid">

            {[
              ["phone", "Telefone comercial"],
              ["whatsapp", "WhatsApp"],
              ["instagram", "Instagram"]
            ].map(([campo, titulo]) => (

              <div
                className="form-field"
                key={campo}
              >
                <label htmlFor={campo}>
                  {titulo}
                </label>

                <input
                  id={campo}
                  value={loja[campo] || ""}
                  disabled={bloqueado}
                  maxLength={150}
                  onChange={e =>
                    alterarCampo(
                      campo,
                      e.target.value
                    )
                  }
                />
              </div>

            ))}

          </div>

        </section>

        <section className="store-card">

          <div className="section-title">
            <MapPin
              size={24}
              className="section-icon"
            />
            <h2>Endereço comercial</h2>
          </div>

          <div className="form-grid">

            {[
              ["address", "Rua / Avenida"],
              ["address_number", "Número"],
              ["complement", "Complemento"],
              ["neighborhood", "Bairro"],
              ["postal_code", "CEP"]
            ].map(([campo, titulo]) => (

              <div
                className="form-field"
                key={campo}
              >
                <label htmlFor={campo}>
                  {titulo}
                </label>

                <input
                  id={campo}
                  value={loja[campo] || ""}
                  disabled={bloqueado}
                  maxLength={200}
                  onChange={e =>
                    alterarCampo(
                      campo,
                      e.target.value
                    )
                  }
                />
              </div>

            ))}

            <div className="form-field">
              <label>Cidade</label>

              <input
                value="Barra da Estiva - BA"
                disabled
              />
            </div>

          </div>

          <label className="checkbox-field">
            <input
              type="checkbox"
              checked={loja.has_physical_store}
              disabled={bloqueado}
              onChange={e =>
                alterarCampo(
                  "has_physical_store",
                  e.target.checked
                )
              }
            />

            Possuo estabelecimento físico
          </label>

        </section>

        {erro && (
          <div
            className="message error-message"
            role="alert"
          >
            <AlertCircle size={20} />
            {erro}
          </div>
        )}

        {sucesso && (
          <div
            className="message success-message"
            role="status"
          >
            <CheckCircle2 size={20} />
            {sucesso}
          </div>
        )}

        <div className="save-area">

          <button
            type="submit"
            className="save-button"
            disabled={bloqueado}
          >
            <Save size={20} />

            {salvando
              ? "Salvando..."
              : "Salvar alterações"}
          </button>

        </div>

      </form>

    </div>
  );
}
