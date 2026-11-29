
"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const statusNames = {
  draft: "Em configuração",
  active: "Publicada",
  inactive: "Desativada",
  suspended: "Suspensa"
};

const statusColors = {
  draft: "#B45309",
  active: "#15803D",
  inactive: "#64748B",
  suspended: "#DC2626"
};

const days = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado"
];

export default function LojasAdmin() {
  const [stores, setStores] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [hours, setHours] = useState([]);
  const [availability, setAvailability] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("success");

  function notify(text, type = "success") {
    setMessage(text);
    setMessageType(type);
  }

  async function loadStores() {
    setLoading(true);

    try {
      const [storesResult, categoriesResult] =
        await Promise.all([
          supabase
            .from("stores")
            .select("*")
            .order("created_at", {
              ascending: false
            }),

          supabase
            .from("categories")
            .select("id,name")
        ]);

      if (storesResult.error) {
        throw storesResult.error;
      }

      if (categoriesResult.error) {
        throw categoriesResult.error;
      }

      setStores(storesResult.data || []);
      setCategories(categoriesResult.data || []);

    } catch (error) {
      notify(error.message, "error");

    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function initialize() {
      const { data, error } =
        await supabase.rpc("is_admin");

      if (error || data !== true) {
        window.location.replace("/");
        return;
      }

      setAuthorized(true);
      await loadStores();
    }

    initialize();
  }, []);

  function getCategoryName(id) {
    return categories.find(
      category => category.id === id
    )?.name || "Não informada";
  }

  function formatDate(value) {
    if (!value) return "Não informado";

    return new Date(value).toLocaleString(
      "pt-BR",
      {
        timeZone: "America/Bahia"
      }
    );
  }

  function formatTime(value) {
    return value
      ? String(value).slice(0, 5)
      : "--:--";
  }

  function closeStore() {
    setSelected(null);
    setHours([]);
    setAvailability(null);
    setDetailsError("");
    setAction("");
    setReason("");
  }

  async function openStore(store) {
    setSelected(store);
    setAction("");
    setReason("");
    setHours([]);
    setAvailability(null);
    setDetailsError("");
    setMessage("");
    setDetailsLoading(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });

    try {
      const [hoursResult, availabilityResult] =
        await Promise.all([
          supabase
            .from("store_hours")
            .select("*")
            .eq("store_id", store.id)
            .order("day_of_week"),

          supabase.rpc(
            "get_store_availability",
            {
              p_store_id: store.id
            }
          )
        ]);

      if (hoursResult.error) {
        throw hoursResult.error;
      }

      setHours(hoursResult.data || []);

      if (availabilityResult.error) {
        throw availabilityResult.error;
      }

      setAvailability(
        availabilityResult.data
      );

    } catch (error) {
      setDetailsError(error.message);

    } finally {
      setDetailsLoading(false);
    }
  }

  function chooseAction(value) {
    setAction(value);
    setReason("");
    setMessage("");
  }

  async function updateStoreStatus() {
    if (!selected || !action || saving) {
      return;
    }

    if (
      action === "suspended" &&
      !reason.trim()
    ) {
      notify(
        "Informe o motivo da suspensão.",
        "error"
      );

      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "admin_set_store_status",
        {
          p_store_id: selected.id,
          p_status: action,
          p_reason: reason.trim() || null
        }
      );

      if (error) throw error;

      closeStore();

      notify(
        "Status da loja atualizado com sucesso!"
      );

      await loadStores();

    } catch (error) {
      notify(error.message, "error");

    } finally {
      setSaving(false);
    }
  }

  const filtered = stores.filter(store => {
    const term = search
      .trim()
      .toLowerCase();

    const matchesSearch = [
      store.name,
      store.slug,
      store.phone,
      store.whatsapp,
      store.neighborhood,
      getCategoryName(store.category_id)
    ].some(value =>
      String(value || "")
        .toLowerCase()
        .includes(term)
    );

    const matchesStatus =
      filter === "all" ||
      store.status === filter;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Total de lojas",
      value: stores.length,
      color: "#082442"
    },
    {
      label: "Em configuração",
      value: stores.filter(
        store => store.status === "draft"
      ).length,
      color: "#B45309"
    },
    {
      label: "Publicadas",
      value: stores.filter(
        store => store.status === "active"
      ).length,
      color: "#15803D"
    },
    {
      label: "Desativadas",
      value: stores.filter(
        store => store.status === "inactive"
      ).length,
      color: "#64748B"
    },
    {
      label: "Suspensas",
      value: stores.filter(
        store => store.status === "suspended"
      ).length,
      color: "#DC2626"
    }
  ];

  if (!authorized) {
    return <p>Verificando permissões...</p>;
  }

  return (
    <div className="stores-admin">

      <style jsx>{`
        .stores-admin {
          color: #082442;
          padding: 10px;
        }

        .heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 25px;
        }

        .heading h1 {
          font-size: 28px;
          margin-bottom: 8px;
        }

        .heading p {
          color: #64748B;
        }

        .stats {
          display: grid;
          grid-template-columns:
            repeat(auto-fit, minmax(150px, 1fr));
          gap: 15px;
          margin-bottom: 25px;
        }

        .stat-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 20px;
        }

        .stat-card span {
          display: block;
          color: #64748B;
          font-size: 13px;
          margin-bottom: 12px;
        }

        .stat-card strong {
          font-size: 30px;
        }

        .panel {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 22px;
          margin-bottom: 25px;
        }

        .filters {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .filters input {
          flex: 1;
          min-width: 180px;
        }

        .filters input,
        .filters select,
        .reason-input {
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 12px;
          font-size: 14px;
          color: #082442;
          background: white;
        }

        .table-scroll {
          overflow-x: auto;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          min-width: 750px;
        }

        th {
          text-align: left;
          background: #F4F6F8;
          padding: 15px;
          font-size: 13px;
        }

        td {
          padding: 16px 15px;
          border-bottom: 1px solid #E2E8F0;
          font-size: 14px;
        }

        .store-name {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .logo-small {
          width: 45px;
          height: 45px;
          border-radius: 8px;
          background: #082442;
          color: white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          overflow: hidden;
          flex-shrink: 0;
        }

        .logo-small img,
        .logo-large img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          background: white;
        }

        .status-label {
          display: inline-block;
          padding: 7px 12px;
          border-radius: 6px;
          background: #F4F6F8;
          font-weight: 700;
          font-size: 12px;
        }

        .primary-button,
        .secondary-button,
        .approve-button,
        .danger-button {
          border: none;
          border-radius: 8px;
          padding: 12px 18px;
          font-weight: 600;
          cursor: pointer;
        }

        .primary-button {
          background: #FF7900;
          color: white;
        }

        .secondary-button {
          background: #F4F6F8;
          color: #082442;
          border: 1px solid #CBD5E1;
        }

        .approve-button {
          background: #15803D;
          color: white;
        }

        .danger-button {
          background: #DC2626;
          color: white;
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .message {
          background: #DCFCE7;
          color: #166534;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
          overflow-wrap: anywhere;
        }

        .message.error {
          background: #FEE2E2;
          color: #991B1B;
        }

        .details-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 20px;
        }

        .banner {
          height: 220px;
          background: #E7EDF3;
          border-radius: 10px;
          overflow: hidden;
          display: flex;
          align-items: center;
          justify-content: center;
          color: #64748B;
        }

        .banner img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .store-profile {
          display: flex;
          align-items: center;
          gap: 20px;
          margin: 25px 0;
        }

        .logo-large {
          width: 90px;
          height: 90px;
          border-radius: 12px;
          background: #082442;
          color: white;
          font-size: 28px;
          font-weight: bold;
          display: flex;
          align-items: center;
          justify-content: center;
          overflow: hidden;
          flex-shrink: 0;
        }

        .store-profile h2 {
          margin-bottom: 8px;
        }

        .store-profile p {
          color: #64748B;
          margin-bottom: 10px;
        }

        .details-grid {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 15px;
          margin: 20px 0;
        }

        .detail {
          background: #F4F6F8;
          border-radius: 8px;
          padding: 15px;
          overflow-wrap: anywhere;
        }

        .detail span {
          display: block;
          color: #64748B;
          font-size: 12px;
          margin-bottom: 8px;
        }

        .detail strong {
          font-size: 14px;
          white-space: pre-wrap;
        }

        .section-title {
          margin-top: 25px;
          margin-bottom: 15px;
        }

        .availability {
          background: #F4F6F8;
          border-radius: 10px;
          padding: 18px;
          margin-bottom: 25px;
        }

        .availability p {
          margin-top: 8px;
          font-size: 14px;
          color: #64748B;
        }

        .hours-row {
          display: flex;
          justify-content: space-between;
          flex-wrap: wrap;
          gap: 10px;
          padding: 14px 0;
          border-bottom: 1px solid #E2E8F0;
          font-size: 14px;
        }

        .action-area {
          display: flex;
          flex-wrap: wrap;
          gap: 12px;
          margin-top: 25px;
        }

        .confirmation {
          background: #F4F6F8;
          border-radius: 10px;
          padding: 20px;
          margin-top: 20px;
        }

        .confirmation p {
          margin-top: 10px;
        }

        .reason-input {
          width: 100%;
          box-sizing: border-box;
          min-height: 100px;
          margin-top: 15px;
          resize: vertical;
        }

        .empty {
          text-align: center;
          padding: 30px;
          color: #64748B;
        }

        .count {
          color: #64748B;
          font-size: 13px;
          margin-top: 20px;
        }

        @media (max-width: 650px) {
          .details-grid {
            grid-template-columns: 1fr;
          }

          .heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .heading h1 {
            font-size: 23px;
          }

          .panel {
            padding: 15px;
          }

          .banner {
            height: 140px;
          }

          .logo-large {
            width: 65px;
            height: 65px;
          }
        }
      `}</style>

      <div className="heading">

        <div>
          <h1>Gerenciamento de lojas</h1>

          <p>
            Gerencie os estabelecimentos
            cadastrados na Alcance.
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          disabled={
            saving ||
            loading ||
            detailsLoading
          }
          onClick={() => {
            closeStore();
            setMessage("");
            loadStores();
          }}
        >
          Atualizar
        </button>

      </div>

      <div className="stats">

        {stats.map(stat => (
          <div
            className="stat-card"
            key={stat.label}
          >
            <span>{stat.label}</span>

            <strong
              style={{ color: stat.color }}
            >
              {stat.value}
            </strong>
          </div>
        ))}

      </div>

      {message && (
        <div
          className={
            "message " +
            (messageType === "error"
              ? "error"
              : "")
          }
          role="status"
        >
          {message}
        </div>
      )}

      {selected && (

        <section className="panel">

          <div className="details-heading">

            <h2>Detalhes da loja</h2>

            <button
              type="button"
              className="secondary-button"
              onClick={closeStore}
              disabled={
                saving || detailsLoading
              }
            >
              Fechar
            </button>

          </div>

          <div className="banner">

            {selected.banner_url ? (
              <img
                src={selected.banner_url}
                alt="Banner da loja"
              />
            ) : (
              <span>Sem banner cadastrado</span>
            )}

          </div>

          <div className="store-profile">

            <div className="logo-large">

              {selected.logo_url ? (
                <img
                  src={selected.logo_url}
                  alt="Logo da loja"
                />
              ) : (
                selected.name
                  ?.slice(0, 2)
                  .toUpperCase()
              )}

            </div>

            <div>

              <h2>{selected.name}</h2>

              <p>Barra da Estiva - BA</p>

              <span
                className="status-label"
                style={{
                  color:
                    statusColors[selected.status]
                }}
              >
                {statusNames[selected.status]}
              </span>

            </div>

          </div>

          <h3 className="section-title">
            Disponibilidade operacional
          </h3>

          <div className="availability">

            {detailsLoading ? (

              <p>Consultando disponibilidade...</p>

            ) : availability ? (

              <>
                <strong
                  style={{
                    color:
                      availability.is_open === true
                        ? "#15803D"
                        : "#B45309"
                  }}
                >
                  {availability.message ||
                    "Disponibilidade consultada"}
                </strong>

                {availability.next_opening && (
                  <p>
                    Próxima abertura:{" "}
                    {String(
                      availability.next_opening
                    )
                      .replace("T", " ")
                      .slice(0, 16)}
                  </p>
                )}
              </>

            ) : (

              <p>
                Disponibilidade não informada.
              </p>

            )}

            {selected.temporarily_closed && (
              <p>
                Fechamento temporário ativo.
                {" "}
                {selected.temporary_closure_reason}
              </p>
            )}

          </div>

          {detailsError && (
            <div className="message error">
              {detailsError}
            </div>
          )}

          <h3 className="section-title">
            Informações comerciais
          </h3>

          <div className="details-grid">

            {[
              ["Nome da loja", selected.name],
              [
                "Categoria",
                getCategoryName(
                  selected.category_id
                )
              ],
              ["Slug", selected.slug],
              ["Telefone", selected.phone],
              ["WhatsApp", selected.whatsapp],
              ["Instagram", selected.instagram],
              ["Descrição", selected.description],
              [
                "Possui loja física?",
                selected.has_physical_store
                  ? "Sim"
                  : "Não"
              ],
              [
                "Entrega habilitada?",
                selected.delivery_enabled
                  ? "Sim"
                  : "Não"
              ],
              [
                "Retirada habilitada?",
                selected.pickup_enabled
                  ? "Sim"
                  : "Não"
              ]
            ].map(([label, value]) => (

              <div
                className="detail"
                key={label}
              >
                <span>{label}</span>

                <strong>
                  {value || "Não informado"}
                </strong>
              </div>

            ))}

          </div>

          <h3 className="section-title">
            Endereço comercial
          </h3>

          <div className="details-grid">

            {[
              ["Cidade", "Barra da Estiva - BA"],
              ["Bairro", selected.neighborhood],
              ["Rua", selected.address],
              ["Número", selected.address_number],
              ["CEP", selected.postal_code],
              ["Complemento", selected.complement]
            ].map(([label, value]) => (

              <div
                className="detail"
                key={label}
              >
                <span>{label}</span>

                <strong>
                  {value || "Não informado"}
                </strong>
              </div>

            ))}

          </div>

          <h3 className="section-title">
            Horários de funcionamento
          </h3>

          {detailsLoading ? (

            <p>Carregando horários...</p>

          ) : hours.length === 0 ? (

            <p>Nenhum horário encontrado.</p>

          ) : (

            [...hours]
              .sort((a, b) =>
                ((a.day_of_week + 6) % 7) -
                ((b.day_of_week + 6) % 7)
              )
              .map(day => (

                <div
                  className="hours-row"
                  key={day.id}
                >

                  <strong>
                    {days[day.day_of_week]}
                  </strong>

                  {day.is_open ? (

                    <span>
                      {formatTime(day.opening_time)}
                      {" às "}
                      {formatTime(day.closing_time)}

                      {day.break_start &&
                        day.break_end && (
                          <>
                            {" | Intervalo: "}
                            {formatTime(day.break_start)}
                            {" às "}
                            {formatTime(day.break_end)}
                          </>
                        )}
                    </span>

                  ) : (

                    <span
                      style={{
                        color: "#DC2626"
                      }}
                    >
                      Fechado
                    </span>

                  )}

                </div>

              ))

          )}

          <h3 className="section-title">
            Informações administrativas
          </h3>

          <div className="details-grid">

            {[
              [
                "Data de criação",
                formatDate(selected.created_at)
              ],
              [
                "Última atualização",
                formatDate(selected.updated_at)
              ],
              [
                "Data de publicação",
                formatDate(selected.published_at)
              ],
              [
                "Status administrativo",
                statusNames[selected.status]
              ]
            ].map(([label, value]) => (

              <div
                className="detail"
                key={label}
              >
                <span>{label}</span>
                <strong>{value}</strong>
              </div>

            ))}

          </div>

          {selected.suspension_reason && (

            <div className="detail">

              <span>Motivo da suspensão</span>

              <strong>
                {selected.suspension_reason}
              </strong>

            </div>

          )}

          <h3 className="section-title">
            Ações administrativas
          </h3>

          <div className="action-area">

            {[
              "draft",
              "inactive",
              "suspended"
            ].includes(selected.status) && (

              <button
                type="button"
                className="approve-button"
                disabled={
                  saving || detailsLoading
                }
                onClick={() =>
                  chooseAction("active")
                }
              >
                {selected.status === "draft"
                  ? "Publicar loja"
                  : "Reativar loja"}
              </button>

            )}

            {selected.status === "active" && (

              <button
                type="button"
                className="secondary-button"
                disabled={
                  saving || detailsLoading
                }
                onClick={() =>
                  chooseAction("inactive")
                }
              >
                Desativar loja
              </button>

            )}

            {[
              "draft",
              "active",
              "inactive"
            ].includes(selected.status) && (

              <button
                type="button"
                className="danger-button"
                disabled={
                  saving || detailsLoading
                }
                onClick={() =>
                  chooseAction("suspended")
                }
              >
                Suspender loja
              </button>

            )}

          </div>

          {action && (

            <div className="confirmation">

              <h3>Confirmar decisão</h3>

              <p>
                {action === "active"
                  ? "A loja terá seu status administrativo alterado para publicada."
                  : action === "inactive"
                    ? "A loja terá seu status alterado para desativada."
                    : "A loja terá seu status alterado para suspensa."}
              </p>

              {action === "suspended" && (

                <textarea
                  className="reason-input"
                  placeholder="Informe o motivo da suspensão..."
                  value={reason}
                  disabled={saving}
                  onChange={event =>
                    setReason(event.target.value)
                  }
                />

              )}

              {messageType === "error" &&
                message && (
                  <p
                    role="alert"
                    style={{ color: "#DC2626" }}
                  >
                    {message}
                  </p>
                )}

              <div className="action-area">

                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => {
                    setAction("");
                    setReason("");
                    setMessage("");
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className={
                    action === "active"
                      ? "approve-button"
                      : "danger-button"
                  }
                  disabled={saving}
                  onClick={updateStoreStatus}
                >
                  {saving
                    ? "Processando..."
                    : "Confirmar decisão"}
                </button>

              </div>

            </div>

          )}

        </section>

      )}

      <section className="panel">

        <div className="filters">

          <input
            placeholder="Pesquisar loja..."
            aria-label="Pesquisar loja"
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />

          <select
            aria-label="Filtrar por status"
            value={filter}
            onChange={event =>
              setFilter(event.target.value)
            }
          >

            <option value="all">
              Todos os status
            </option>

            <option value="draft">
              Em configuração
            </option>

            <option value="active">
              Publicadas
            </option>

            <option value="inactive">
              Desativadas
            </option>

            <option value="suspended">
              Suspensas
            </option>

          </select>

        </div>

        {loading ? (

          <p className="empty">
            Carregando lojas...
          </p>

        ) : (

          <div className="table-scroll">

            <table>

              <thead>

                <tr>
                  <th>Loja</th>
                  <th>Categoria</th>
                  <th>Telefone</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>

              </thead>

              <tbody>

                {filtered.map(store => (

                  <tr key={store.id}>

                    <td>

                      <div className="store-name">

                        <div className="logo-small">

                          {store.logo_url ? (

                            <img
                              src={store.logo_url}
                              alt=""
                            />

                          ) : (

                            store.name
                              ?.slice(0, 2)
                              .toUpperCase()

                          )}

                        </div>

                        <strong>
                          {store.name}
                        </strong>

                      </div>

                    </td>

                    <td>
                      {getCategoryName(
                        store.category_id
                      )}
                    </td>

                    <td>
                      {store.phone ||
                        store.whatsapp ||
                        "Não informado"}
                    </td>

                    <td>

                      <span
                        className="status-label"
                        style={{
                          color:
                            statusColors[store.status]
                        }}
                      >
                        {statusNames[store.status]}
                      </span>

                    </td>

                    <td>

                      <button
                        type="button"
                        className="primary-button"
                        disabled={
                          saving || detailsLoading
                        }
                        onClick={() =>
                          openStore(store)
                        }
                      >
                        Visualizar
                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

            {filtered.length === 0 && (

              <p className="empty">
                Nenhuma loja encontrada.
              </p>

            )}

          </div>

        )}

        <p className="count">
          Exibindo {filtered.length} de
          {" "}{stores.length} lojas.
        </p>

      </section>

    </div>
  );
}
