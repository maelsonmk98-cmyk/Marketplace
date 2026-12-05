"use client";

import { useEffect, useState } from "react";

import {
  Store,
  MapPin,
  Phone,
  Save,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { supabase } from "../../../lib/supabase";
import StoreImageUpload from "../../../components/StoreImageUpload";
import StoreHours from "../../../components/StoreHours";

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

    if (loja.status === "suspended") {
      setErro("Sua loja está suspensa.");
      return;
    }

    if (!loja.name?.trim()) {
      setErro("Informe o nome da loja.");
      return;
    }

    if (!loja.category_id) {
      setErro("Selecione uma categoria.");
      return;
    }

    if (loja.pickup_enabled && [loja.address, loja.address_number, loja.neighborhood].some(value => !value?.trim())) {
      setErro("Preencha rua, número e bairro para oferecer retirada na loja.");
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
          delivery_enabled: Boolean(loja.delivery_enabled),
          pickup_enabled: Boolean(loja.pickup_enabled),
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

      setLoja(anterior => ({
        ...data,
        logo_url: anterior.logo_url,
        banner_url: anterior.banner_url
      }));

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

        .store-identity {
          display: flex;
          align-items: center;
          gap: 25px;
          margin-top: 25px;
          padding-top: 25px;
          border-top: 1px solid #E2E8F0;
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

        .store-status.active {
          background: #DCFCE7;
          color: #166534;
        }

        .store-status.inactive {
          background: #E2E8F0;
          color: #475569;
        }

        .store-status.suspended {
          background: #FEE2E2;
          color: #991B1B;
        }

        .store-status.draft {
          background: #FFF0E0;
          color: #B45309;
        }

        .store-admin-alert {
          display: flex;
          align-items: flex-start;
          gap: 15px;
          padding: 22px;
          border-radius: 12px;
          margin-bottom: 24px;
          border: 1px solid;
          line-height: 1.6;
        }

        .store-admin-alert.suspended {
          background: #FEF2F2;
          border-color: #FECACA;
          color: #991B1B;
        }

        .store-admin-alert.inactive {
          background: #F1F5F9;
          border-color: #CBD5E1;
          color: #475569;
        }

        .store-admin-alert.draft {
          background: #FFF7ED;
          border-color: #FED7AA;
          color: #9A3412;
        }

        .store-admin-alert h3 {
          margin: 0 0 8px;
          font-size: 18px;
        }

        .store-admin-alert p {
          margin: 8px 0;
          font-size: 14px;
        }

        .store-admin-alert :global(svg) {
          flex-shrink: 0;
        }

        .suspension-reason {
          background: #FFFFFF;
          border: 1px solid #FECACA;
          border-radius: 8px;
          padding: 14px;
          margin: 15px 0;
          overflow-wrap: anywhere;
          white-space: pre-wrap;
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
          cursor: not-allowed;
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
          margin-bottom: 20px;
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

          .store-identity {
            flex-direction: column;
            align-items: flex-start;
          }

          .form-grid {
            grid-template-columns: 1fr;
          }

          .store-card {
            padding: 18px;
          }

          .store-heading h1 {
            font-size: 25px;
          }

          .save-button {
            width: 100%;
          }

          .store-admin-alert {
            padding: 16px;
            gap: 10px;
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

      {loja.status === "suspended" && (
        <div
          className="store-admin-alert suspended"
          role="alert"
        >
          <AlertCircle size={28} />

          <div>
            <h3>Sua loja está suspensa</h3>

            <p>
              Sua loja foi suspensa pela
              administração da Alcance.
            </p>

            <div className="suspension-reason">
              <strong>
                Motivo da suspensão:
              </strong>

              <p>
                {loja.suspension_reason?.trim() ||
                  "Motivo não informado pela administração."}
              </p>
            </div>

            <p>
              As alterações cadastrais estão
              bloqueadas enquanto sua loja
              estiver suspensa.
            </p>

            <p>
              Entre em contato com a administração
              da Alcance para regularizar sua
              situação.
            </p>
          </div>
        </div>
      )}

      {loja.status === "inactive" && (
        <div className="store-admin-alert inactive">
          <AlertCircle size={28} />

          <div>
            <h3>Sua loja está inativa</h3>

            <p>
              A publicação da sua loja foi
              desativada pela administração
              da Alcance.
            </p>

            <p>
              Você pode continuar atualizando
              suas informações comerciais e
              horários de funcionamento.
            </p>

            <p>
              Entre em contato com a administração
              para solicitar a reativação.
            </p>
          </div>
        </div>
      )}

      {loja.status === "draft" && (
        <div className="store-admin-alert draft">
          <AlertCircle size={28} />

          <div>
            <h3>Sua loja está em configuração</h3>

            <p>
              Complete suas informações comerciais,
              adicione sua logo, banner e configure
              seus horários de funcionamento.
            </p>

            <p>
              Sua loja aguarda publicação pela
              administração da Alcance.
            </p>
          </div>
        </div>
      )}

      <section className="store-card">

        <StoreImageUpload
          storeId={loja.id}
          tipo="banner"
          imagemAtual={loja.banner_url}
          disabled={bloqueado}
          onUploaded={dados =>
            setLoja(anterior => ({
              ...anterior,
              banner_url: dados.banner_url
            }))
          }
        />

        <div className="store-identity">

          <div>
            <StoreImageUpload
              storeId={loja.id}
              tipo="logo"
              imagemAtual={loja.logo_url}
              disabled={bloqueado}
              onUploaded={dados =>
                setLoja(anterior => ({
                  ...anterior,
                  logo_url: dados.logo_url
                }))
              }
            />
          </div>

          <div>
            <h2>{loja.name}</h2>

            <p>Barra da Estiva - BA</p>

            <span
              className={`store-status ${loja.status}`}
            >
              {statusLabels[loja.status] ||
                loja.status}
            </span>
          </div>

        </div>

        <p className="store-note">
          {loja.status === "suspended"
            ? "A visualização das imagens está disponível, mas alterações estão bloqueadas durante a suspensão."
            : "As imagens são salvas automaticamente após o envio. Para salvar os demais dados, use o botão Salvar alterações."}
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

          <div className="commerce-actions">
            <label><input type="checkbox" checked={Boolean(loja.delivery_enabled)} disabled={bloqueado}
              onChange={e => alterarCampo("delivery_enabled", e.target.checked)} /> Oferecer entrega</label>
            <label><input type="checkbox" checked={Boolean(loja.pickup_enabled)} disabled={bloqueado}
              onChange={e => alterarCampo("pickup_enabled", e.target.checked)} /> Oferecer retirada neste endereço</label>
          </div>
          <p>Ao habilitar a retirada, o endereço comercial aparece nos produtos que aceitam essa modalidade.</p>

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

              <label htmlFor="city">
                Cidade
              </label>

              <input
                id="city"
                value="Barra da Estiva - BA"
                disabled
              />

            </div>

          </div>

          <label className="checkbox-field">

            <input
              type="checkbox"
              checked={!!loja.has_physical_store}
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

            {loja.status === "suspended"
              ? "Alterações bloqueadas"
              : salvando
                ? "Salvando..."
                : "Salvar alterações"}

          </button>

        </div>

      </form>

      <StoreHours
        storeId={loja.id}
        disabled={bloqueado}
      />

    </div>
  );
}
