"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../../lib/supabase";

const statusNames = {
  pending: "Pendente",
  approved: "Aprovado",
  rejected: "Reprovado",
  suspended: "Suspenso"
};

const statusColors = {
  pending: "#B45309",
  approved: "#15803D",
  rejected: "#DC2626",
  suspended: "#991B1B"
};

export default function VendedoresAdmin() {
  const [applications, setApplications] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [selected, setSelected] = useState(null);
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");

  async function loadApplications() {
    setLoading(true);

    try {
      const { data, error } = await supabase
        .from("seller_applications")
        .select("*")
        .order("created_at", {
          ascending: false
        });

      if (error) throw error;

      setApplications(data || []);

      const categoryResult = await supabase
        .from("categories")
        .select("id,name");

      if (categoryResult.error) {
        throw categoryResult.error;
      }

      setCategories(categoryResult.data || []);

    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    async function initialize() {
      const { data, error } = await supabase
        .rpc("is_admin");

      if (error || data !== true) {
        window.location.replace("/");
        return;
      }

      setAuthorized(true);
      await loadApplications();
    }

    initialize();
  }, []);

  function openApplication(application) {
    setSelected(application);
    setAction("");
    setReason("");
    setMessage("");

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  function closeApplication() {
    setSelected(null);
    setAction("");
    setReason("");
  }

  async function reviewApplication() {
    if (!selected || !action || saving) return;

    if (
      ["rejected", "suspended"].includes(action)
      && !reason.trim()
    ) {
      setMessage("Informe o motivo da decisão.");
      return;
    }

    setSaving(true);
    setMessage("");

    try {
      const { error } = await supabase.rpc(
        "admin_review_seller",
        {
          p_application_id: selected.id,
          p_status: action,
          p_reason: reason.trim() || null
        }
      );

      if (error) throw error;

      closeApplication();

      setMessage(
        "Solicitação atualizada com sucesso!"
      );

      await loadApplications();

    } catch (error) {
      setMessage(error.message);
    } finally {
      setSaving(false);
    }
  }

  function getCategoryName(id) {
    return categories.find(
      category => category.id === id
    )?.name || "Não informada";
  }

  function formatDate(value) {
    if (!value) return "Não informado";

    return new Date(value)
      .toLocaleString("pt-BR");
  }

  const filtered = applications.filter(item => {
    const term = search.toLowerCase().trim();

    const matchesSearch = [
      item.business_name,
      item.responsible_name,
      item.email,
      item.phone
    ].some(value =>
      String(value || "")
        .toLowerCase()
        .includes(term)
    );

    const matchesStatus =
      filter === "all" ||
      item.status === filter;

    return matchesSearch && matchesStatus;
  });

  const stats = [
    {
      label: "Total de solicitações",
      value: applications.length
    },
    {
      label: "Pendentes",
      value: applications.filter(
        item => item.status === "pending"
      ).length
    },
    {
      label: "Aprovados",
      value: applications.filter(
        item => item.status === "approved"
      ).length
    },
    {
      label: "Reprovados",
      value: applications.filter(
        item => item.status === "rejected"
      ).length
    },
    {
      label: "Suspensos",
      value: applications.filter(
        item => item.status === "suspended"
      ).length
    }
  ];

  if (!authorized) {
    return <p>Verificando permissões...</p>;
  }

  return (
    <div className="seller-admin">

      <style jsx>{`
        .seller-admin {
          color: #082442;
          padding: 10px;
        }

        .seller-heading {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 20px;
          margin-bottom: 25px;
        }

        .seller-heading h1 {
          font-size: 28px;
          margin-bottom: 8px;
        }

        .seller-heading p {
          color: #64748B;
        }

        .seller-stats {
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

        .seller-panel {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 12px;
          padding: 22px;
          margin-bottom: 25px;
        }

        .seller-filters {
          display: flex;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 20px;
        }

        .seller-filters input {
          flex: 1;
          min-width: 180px;
        }

        .seller-filters input,
        .seller-filters select,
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

        .seller-table {
          width: 100%;
          border-collapse: collapse;
          min-width: 800px;
        }

        .seller-table th {
          text-align: left;
          background: #F4F6F8;
          padding: 15px;
          font-size: 13px;
        }

        .seller-table td {
          padding: 16px 15px;
          border-bottom: 1px solid #E2E8F0;
          font-size: 14px;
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

        .seller-message {
          background: #FFF0E0;
          color: #92400E;
          padding: 15px;
          border-radius: 8px;
          margin-bottom: 20px;
          overflow-wrap: anywhere;
        }

        .details-heading {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 15px;
          margin-bottom: 25px;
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

        @media (max-width: 650px) {
          .details-grid {
            grid-template-columns: 1fr;
          }

          .seller-heading {
            align-items: flex-start;
            flex-direction: column;
          }

          .seller-heading h1 {
            font-size: 23px;
          }

          .seller-panel {
            padding: 15px;
          }
        }
      `}</style>

      <div className="seller-heading">

        <div>
          <h1>Gerenciamento de vendedores</h1>
          <p>
            Analise e gerencie os comerciantes
            da Alcance.
          </p>
        </div>

        <button
          type="button"
          className="secondary-button"
          onClick={loadApplications}
          disabled={saving}
        >
          Atualizar
        </button>

      </div>

      <div className="seller-stats">

        {stats.map(stat => (
          <div
            className="stat-card"
            key={stat.label}
          >
            <span>{stat.label}</span>
            <strong>{stat.value}</strong>
          </div>
        ))}

      </div>

      {message && (
        <div
          className="seller-message"
          role="status"
        >
          {message}
        </div>
      )}

      {selected && (

        <section className="seller-panel">

          <div className="details-heading">

            <div>
              <h2>{selected.business_name}</h2>

              <span
                className="status-label"
                style={{
                  color: statusColors[selected.status]
                }}
              >
                {statusNames[selected.status]}
              </span>
            </div>

            <button
              type="button"
              className="secondary-button"
              onClick={closeApplication}
              disabled={saving}
            >
              Fechar
            </button>

          </div>

          <h3>Dados do responsável</h3>

          <div className="details-grid">

            {[
              [
                "Nome completo",
                selected.responsible_name
              ],
              [
                selected.document_type,
                selected.document_number
              ],
              [
                "WhatsApp",
                selected.phone
              ],
              [
                "E-mail",
                selected.email
              ]
            ].map(([label, value]) => (

              <div className="detail" key={label}>
                <span>{label}</span>
                <strong>
                  {value || "Não informado"}
                </strong>
              </div>

            ))}

          </div>

          <h3>Dados comerciais</h3>

          <div className="details-grid">

            {[
              [
                "Nome comercial",
                selected.business_name
              ],
              [
                "Categoria",
                getCategoryName(selected.category_id)
              ],
              [
                "Instagram",
                selected.instagram
              ],
              [
                "Possui loja física?",
                selected.has_physical_store
                  ? "Sim"
                  : "Não"
              ],
              [
                "Descrição",
                selected.description
              ],
              [
                "Data da solicitação",
                formatDate(selected.created_at)
              ]
            ].map(([label, value]) => (

              <div className="detail" key={label}>
                <span>{label}</span>
                <strong>
                  {value || "Não informado"}
                </strong>
              </div>

            ))}

          </div>

          <h3>Endereço comercial</h3>

          <div className="details-grid">

            {[
              ["Cidade", "Barra da Estiva - BA"],
              ["Bairro", selected.neighborhood],
              ["Rua", selected.address],
              ["Número", selected.address_number],
              ["CEP", selected.postal_code],
              ["Complemento", selected.complement]
            ].map(([label, value]) => (

              <div className="detail" key={label}>
                <span>{label}</span>
                <strong>
                  {value || "Não informado"}
                </strong>
              </div>

            ))}

          </div>

          {selected.reviewed_at && (

            <div className="detail">
              <span>Última análise</span>
              <strong>
                {formatDate(selected.reviewed_at)}
              </strong>
            </div>

          )}

          {selected.rejection_reason && (

            <div
              className="detail"
              style={{ marginTop: 15 }}
            >
              <span>Motivo da decisão anterior</span>
              <strong>
                {selected.rejection_reason}
              </strong>
            </div>

          )}

          <div className="action-area">

            {selected.status === "pending" && (

              <>
                <button
                  type="button"
                  className="approve-button"
                  disabled={saving}
                  onClick={() => {
                    setAction("approved");
                    setReason("");
                  }}
                >
                  Aprovar vendedor
                </button>

                <button
                  type="button"
                  className="danger-button"
                  disabled={saving}
                  onClick={() => {
                    setAction("rejected");
                    setReason("");
                  }}
                >
                  Reprovar solicitação
                </button>
              </>

            )}

            {selected.status === "approved" && (

              <button
                type="button"
                className="danger-button"
                disabled={saving}
                onClick={() => {
                  setAction("suspended");
                  setReason("");
                }}
              >
                Suspender vendedor
              </button>

            )}

            {["suspended", "rejected"].includes(
              selected.status
            ) && (

              <button
                type="button"
                className="approve-button"
                disabled={saving}
                onClick={() => {
                  setAction("approved");
                  setReason("");
                }}
              >
                {selected.status === "suspended"
                  ? "Reativar vendedor"
                  : "Aprovar vendedor"}
              </button>

            )}

          </div>

          {action && (

            <div className="confirmation">

              <h3>Confirmar decisão</h3>

              <p>
                {action === "approved"
                  ? "O usuário receberá a função de vendedor."
                  : action === "rejected"
                    ? "A solicitação será reprovada."
                    : "O usuário perderá a função de vendedor."}
              </p>

              {action !== "approved" && (

                <textarea
                  className="reason-input"
                  placeholder="Informe o motivo..."
                  value={reason}
                  disabled={saving}
                  onChange={event =>
                    setReason(event.target.value)
                  }
                />

              )}

              {message && (
                <p role="status">{message}</p>
              )}

              <div className="action-area">

                <button
                  type="button"
                  className="secondary-button"
                  disabled={saving}
                  onClick={() => {
                    setAction("");
                    setReason("");
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="button"
                  className={
                    action === "approved"
                      ? "approve-button"
                      : "danger-button"
                  }
                  disabled={saving}
                  onClick={reviewApplication}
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

      <section className="seller-panel">

        <div className="seller-filters">

          <input
            placeholder="Pesquisar vendedor..."
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />

          <select
            value={filter}
            onChange={event =>
              setFilter(event.target.value)
            }
          >
            <option value="all">
              Todos os status
            </option>
            <option value="pending">
              Pendentes
            </option>
            <option value="approved">
              Aprovados
            </option>
            <option value="rejected">
              Reprovados
            </option>
            <option value="suspended">
              Suspensos
            </option>
          </select>

        </div>

        {loading ? (

          <p className="empty">
            Carregando vendedores...
          </p>

        ) : (

          <div className="table-scroll">

            <table className="seller-table">

              <thead>
                <tr>
                  <th>Nome comercial</th>
                  <th>Responsável</th>
                  <th>Categoria</th>
                  <th>Documento</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>

              <tbody>

                {filtered.map(item => (

                  <tr key={item.id}>

                    <td>
                      <strong>
                        {item.business_name}
                      </strong>
                    </td>

                    <td>
                      {item.responsible_name}
                    </td>

                    <td>
                      {getCategoryName(item.category_id)}
                    </td>

                    <td>
                      {item.document_type}
                    </td>

                    <td>

                      <span
                        className="status-label"
                        style={{
                          color: statusColors[item.status]
                        }}
                      >
                        {statusNames[item.status]}
                      </span>

                    </td>

                    <td>

                      <button
                        type="button"
                        className="primary-button"
                        disabled={saving}
                        onClick={() =>
                          openApplication(item)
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
                Nenhum vendedor encontrado.
              </p>
            )}

          </div>

        )}

        <p style={{
          color: "#64748B",
          fontSize: 13,
          marginTop: 20
        }}>
          Exibindo {filtered.length} de
          {" "}{applications.length} solicitações.
        </p>

      </section>

    </div>
  );
}
