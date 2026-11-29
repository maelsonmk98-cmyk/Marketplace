"use client";

import { useEffect, useState } from "react";
import {
  Clock,
  Save,
  Store,
  AlertCircle,
  CheckCircle2
} from "lucide-react";

import { supabase } from "../lib/supabase";

const dias = [
  { id: 1, nome: "Segunda-feira" },
  { id: 2, nome: "Terça-feira" },
  { id: 3, nome: "Quarta-feira" },
  { id: 4, nome: "Quinta-feira" },
  { id: 5, nome: "Sexta-feira" },
  { id: 6, nome: "Sábado" },
  { id: 0, nome: "Domingo" }
];

export default function StoreHours({
  storeId,
  disabled = false
}) {
  const [horarios, setHorarios] = useState([]);
  const [fechada, setFechada] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [salvandoStatus, setSalvandoStatus] =
    useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setLoading(true);
      setErro("");

      try {
        const { data, error } = await supabase
          .from("store_hours")
          .select("*")
          .eq("store_id", storeId);

        if (error) throw error;

        const {
          data: loja,
          error: storeError
        } = await supabase
          .from("stores")
          .select(
            "temporarily_closed, temporary_closure_reason"
          )
          .eq("id", storeId)
          .single();

        if (storeError) throw storeError;

        if (!ativo) return;

        if (!data || data.length !== 7) {
          throw new Error(
            "Os horários da loja não foram inicializados corretamente."
          );
        }

        setHorarios(
          dias.map(dia => {
            const registro = data.find(
              item => item.day_of_week === dia.id
            );

            return {
              id: registro.id,
              day_of_week: dia.id,
              nome: dia.nome,
              is_open: registro.is_open,
              opening_time:
                registro.opening_time?.slice(0, 5) ||
                "08:00",
              closing_time:
                registro.closing_time?.slice(0, 5) ||
                "18:00",
              intervalo: Boolean(
                registro.break_start &&
                registro.break_end
              ),
              break_start:
                registro.break_start?.slice(0, 5) ||
                "12:00",
              break_end:
                registro.break_end?.slice(0, 5) ||
                "14:00"
            };
          })
        );

        setFechada(
          Boolean(loja.temporarily_closed)
        );

        setMotivo(
          loja.temporary_closure_reason || ""
        );

      } catch (error) {
        if (ativo) {
          setErro(
            error.message ||
            "Não foi possível carregar os horários."
          );
        }
      } finally {
        if (ativo) setLoading(false);
      }
    }

    if (storeId) carregar();

    return () => {
      ativo = false;
    };

  }, [storeId]);

  function alterar(dia, campo, valor) {
    setHorarios(anterior =>
      anterior.map(item =>
        item.day_of_week === dia
          ? { ...item, [campo]: valor }
          : item
      )
    );

    setErro("");
    setSucesso("");
  }

  function copiarSegunda() {
    const segunda = horarios.find(
      item => item.day_of_week === 1
    );

    if (!segunda) return;

    setHorarios(anterior =>
      anterior.map(item => {
        if (
          item.day_of_week >= 2 &&
          item.day_of_week <= 5
        ) {
          return {
            ...item,
            is_open: segunda.is_open,
            opening_time: segunda.opening_time,
            closing_time: segunda.closing_time,
            intervalo: segunda.intervalo,
            break_start: segunda.break_start,
            break_end: segunda.break_end
          };
        }

        return item;
      })
    );

    setErro("");
    setSucesso("");
  }

  async function salvarHorarios() {
    if (disabled || salvando || salvandoStatus) return;

    setErro("");
    setSucesso("");

    if (horarios.length !== 7) {
      setErro("Não foi possível localizar os sete dias.");
      return;
    }

    for (const dia of horarios) {
      if (!dia.is_open) continue;

      if (
        !dia.opening_time ||
        !dia.closing_time ||
        dia.opening_time >= dia.closing_time
      ) {
        setErro(
          `${dia.nome}: informe horários válidos de abertura e fechamento.`
        );
        return;
      }

      if (dia.intervalo) {
        if (
          !dia.break_start ||
          !dia.break_end ||
          dia.break_start >= dia.break_end ||
          dia.break_start <= dia.opening_time ||
          dia.break_end >= dia.closing_time
        ) {
          setErro(
            `${dia.nome}: o intervalo deve estar dentro do horário de funcionamento.`
          );
          return;
        }
      }
    }

    setSalvando(true);

    let concluidos = 0;

    try {
      for (const dia of horarios) {
        const { error } = await supabase
          .from("store_hours")
          .update({
            is_open: dia.is_open,

            opening_time: dia.is_open
              ? dia.opening_time
              : null,

            closing_time: dia.is_open
              ? dia.closing_time
              : null,

            break_start:
              dia.is_open && dia.intervalo
                ? dia.break_start
                : null,

            break_end:
              dia.is_open && dia.intervalo
                ? dia.break_end
                : null
          })
          .eq("id", dia.id)
          .eq("store_id", storeId)
          .select("id")
          .single();

        if (error) throw error;

        concluidos++;
      }

      setSucesso(
        "Horários salvos com sucesso!"
      );

    } catch (error) {
      setErro(
        `Não foi possível concluir o salvamento. ${concluidos} de 7 dias foram salvos. Tente novamente. ${error.message || ""}`
      );
    } finally {
      setSalvando(false);
    }
  }

  async function salvarDisponibilidade() {
    if (disabled || salvando || salvandoStatus) return;

    setErro("");
    setSucesso("");
    setSalvandoStatus(true);

    try {
      const { data, error } = await supabase.rpc(
        "set_my_store_availability",
        {
          p_closed: fechada,
          p_reason: fechada
            ? motivo.trim() || null
            : null
        }
      );

      if (error) throw error;

      if (data !== true) {
        throw new Error(
          "Não foi possível confirmar a alteração."
        );
      }

      if (!fechada) setMotivo("");

      setSucesso(
        fechada
          ? "Loja fechada temporariamente."
          : "Fechamento temporário desativado. Sua loja seguirá os horários cadastrados."
      );

    } catch (error) {
      setErro(
        error.message ||
        "Não foi possível atualizar a disponibilidade."
      );
    } finally {
      setSalvandoStatus(false);
    }
  }

  const bloqueado =
    disabled || salvando || salvandoStatus;

  if (loading) {
    return <p>Carregando horários...</p>;
  }

  if (horarios.length !== 7) {
    return (
      <p role="alert">
        {erro || "Horários indisponíveis."}
      </p>
    );
  }

  return (
    <div className="store-hours">

      <style jsx>{`
        .store-hours {
          color: #082442;
        }

        .hours-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 14px;
          padding: 25px;
          margin-bottom: 22px;
        }

        .hours-title {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 10px;
        }

        .hours-title h2 {
          font-size: 20px;
          margin: 0;
        }

        .hours-description {
          color: #64748B;
          font-size: 14px;
          line-height: 1.6;
          margin-bottom: 22px;
        }

        .hours-row {
          display: grid;
          grid-template-columns: 170px 1fr;
          gap: 20px;
          align-items: start;
          padding: 20px 0;
          border-bottom: 1px solid #E2E8F0;
        }

        .day-label {
          display: flex;
          align-items: center;
          gap: 10px;
          font-weight: 600;
          font-size: 14px;
          padding-top: 10px;
        }

        input[type="checkbox"] {
          width: 18px;
          height: 18px;
          accent-color: #FF7900;
          cursor: pointer;
        }

        .time-fields {
          display: flex;
          align-items: center;
          gap: 12px;
          flex-wrap: wrap;
        }

        .time-field {
          display: flex;
          flex-direction: column;
          gap: 6px;
        }

        .time-field span {
          font-size: 12px;
          color: #64748B;
        }

        input[type="time"] {
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 10px;
          background: white;
          color: #082442;
          font-size: 14px;
        }

        .break-option {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 14px 0;
          font-size: 13px;
          color: #475569;
        }

        .break-fields {
          background: #F4F6F8;
          border-radius: 8px;
          padding: 14px;
        }

        .closed-label {
          display: inline-block;
          background: #F1F5F9;
          color: #64748B;
          padding: 8px 14px;
          border-radius: 6px;
          font-size: 13px;
        }

        .copy-button {
          background: #FFF0E0;
          color: #B45309;
          border: 1px solid #FED7AA;
          border-radius: 8px;
          padding: 10px 15px;
          cursor: pointer;
          font-weight: 600;
          margin-bottom: 12px;
        }

        .save-area {
          display: flex;
          justify-content: flex-end;
          margin-top: 24px;
        }

        .hours-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 10px;
          background: #FF7900;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 14px 22px;
          cursor: pointer;
          font-weight: 700;
        }

        button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .availability-option {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 14px;
          font-weight: 600;
          margin: 20px 0;
        }

        .reason-field {
          display: flex;
          flex-direction: column;
          gap: 10px;
          font-size: 14px;
        }

        textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 12px;
          min-height: 90px;
          resize: vertical;
          font-size: 14px;
          color: #082442;
        }

        .warning {
          background: #FFF0E0;
          color: #B45309;
          border-radius: 8px;
          padding: 14px;
          font-size: 13px;
          line-height: 1.6;
          margin-top: 15px;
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

        .error {
          background: #FEE2E2;
          color: #991B1B;
        }

        .success {
          background: #DCFCE7;
          color: #166534;
        }

        @media (max-width: 650px) {
          .hours-card {
            padding: 18px;
          }

          .hours-row {
            grid-template-columns: 1fr;
            gap: 12px;
          }

          .hours-button {
            width: 100%;
          }

          .day-label {
            padding-top: 0;
          }
        }
      `}</style>

      {erro && (
        <div
          className="message error"
          role="alert"
        >
          <AlertCircle size={20} />
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          className="message success"
          role="status"
        >
          <CheckCircle2 size={20} />
          {sucesso}
        </div>
      )}

      <section className="hours-card">

        <div className="hours-title">
          <Clock size={24} color="#FF7900" />
          <h2>Horários de funcionamento</h2>
        </div>

        <p className="hours-description">
          Configure os dias e horários de
          atendimento da sua loja.
          Horário de Barra da Estiva - BA.
        </p>

        <button
          type="button"
          className="copy-button"
          disabled={bloqueado}
          onClick={copiarSegunda}
        >
          Copiar segunda para terça a sexta
        </button>

        {horarios.map(dia => (
          <div
            className="hours-row"
            key={dia.day_of_week}
          >

            <label className="day-label">
              <input
                type="checkbox"
                checked={dia.is_open}
                disabled={bloqueado}
                onChange={e =>
                  alterar(
                    dia.day_of_week,
                    "is_open",
                    e.target.checked
                  )
                }
              />

              {dia.nome}
            </label>

            <div>

              {dia.is_open ? (
                <>

                  <div className="time-fields">

                    <label className="time-field">
                      <span>Abertura</span>

                      <input
                        type="time"
                        value={dia.opening_time}
                        disabled={bloqueado}
                        onChange={e =>
                          alterar(
                            dia.day_of_week,
                            "opening_time",
                            e.target.value
                          )
                        }
                      />
                    </label>

                    <span>às</span>

                    <label className="time-field">
                      <span>Fechamento</span>

                      <input
                        type="time"
                        value={dia.closing_time}
                        disabled={bloqueado}
                        onChange={e =>
                          alterar(
                            dia.day_of_week,
                            "closing_time",
                            e.target.value
                          )
                        }
                      />
                    </label>

                  </div>

                  <label className="break-option">

                    <input
                      type="checkbox"
                      checked={dia.intervalo}
                      disabled={bloqueado}
                      onChange={e =>
                        alterar(
                          dia.day_of_week,
                          "intervalo",
                          e.target.checked
                        )
                      }
                    />

                    Possui intervalo para almoço

                  </label>

                  {dia.intervalo && (
                    <div className="time-fields break-fields">

                      <label className="time-field">
                        <span>Início do intervalo</span>

                        <input
                          type="time"
                          value={dia.break_start}
                          disabled={bloqueado}
                          onChange={e =>
                            alterar(
                              dia.day_of_week,
                              "break_start",
                              e.target.value
                            )
                          }
                        />
                      </label>

                      <span>às</span>

                      <label className="time-field">
                        <span>Fim do intervalo</span>

                        <input
                          type="time"
                          value={dia.break_end}
                          disabled={bloqueado}
                          onChange={e =>
                            alterar(
                              dia.day_of_week,
                              "break_end",
                              e.target.value
                            )
                          }
                        />
                      </label>

                    </div>
                  )}

                </>
              ) : (
                <span className="closed-label">
                  Fechado
                </span>
              )}

            </div>

          </div>
        ))}

        <div className="save-area">

          <button
            type="button"
            className="hours-button"
            disabled={bloqueado}
            onClick={salvarHorarios}
          >
            <Save size={19} />

            {salvando
              ? "Salvando..."
              : "Salvar horários"}
          </button>

        </div>

      </section>

      <section className="hours-card">

        <div className="hours-title">
          <Store size={24} color="#FF7900" />
          <h2>Disponibilidade da loja</h2>
        </div>

        <p className="hours-description">
          Controle o fechamento temporário
          do seu estabelecimento.
        </p>

        <label className="availability-option">

          <input
            type="checkbox"
            checked={fechada}
            disabled={bloqueado}
            onChange={e => {
              setFechada(e.target.checked);
              setErro("");
              setSucesso("");
            }}
          />

          Fechar loja temporariamente

        </label>

        {fechada && (
          <>

            <label className="reason-field">

              Motivo do fechamento (opcional)

              <textarea
                value={motivo}
                maxLength={300}
                disabled={bloqueado}
                placeholder="Ex.: Feriado, inventário ou manutenção."
                onChange={e => {
                  setMotivo(e.target.value);
                  setSucesso("");
                }}
              />

              <small>
                {motivo.length}/300 caracteres
              </small>

            </label>

            <div className="warning">
              Após salvar, o fechamento temporário
              terá prioridade sobre os horários
              semanais cadastrados.
            </div>

          </>
        )}

        <div className="save-area">

          <button
            type="button"
            className="hours-button"
            disabled={bloqueado}
            onClick={salvarDisponibilidade}
          >
            <Save size={19} />

            {salvandoStatus
              ? "Salvando..."
              : "Salvar disponibilidade"}
          </button>

        </div>

      </section>

    </div>
  );
}
