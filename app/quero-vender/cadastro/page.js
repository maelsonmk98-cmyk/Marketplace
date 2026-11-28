"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "../../../lib/supabase";

const initialForm = {
  responsible_name: "",
  business_name: "",
  document_type: "CPF",
  document_number: "",
  phone: "",
  email: "",
  address: "",
  address_number: "",
  complement: "",
  neighborhood: "",
  postal_code: "",
  category_id: "",
  instagram: "",
  description: "",
  has_physical_store: false
};

const statuses = {
  pending: "Aguardando aprovação",
  approved: "Cadastro aprovado",
  rejected: "Cadastro reprovado",
  suspended: "Cadastro suspenso"
};

export default function CadastroVendedor() {
  const [form, setForm] = useState(initialForm);
  const [categories, setCategories] = useState([]);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [city, setCity] = useState(null);
  const [application, setApplication] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function initialize() {
      try {
        const {
          data: { user },
          error: authError
        } = await supabase.auth.getUser();

        if (!user) return;
        if (authError) throw authError;

        setUser(user);

        const profileResult = await supabase
          .from("profiles")
          .select("*")
          .eq("id", user.id)
          .single();

        if (profileResult.error) {
          throw profileResult.error;
        }

        setProfile(profileResult.data);

        const applicationResult = await supabase
          .from("seller_applications")
          .select("id,status,rejection_reason,business_name")
          .eq("user_id", user.id)
          .maybeSingle();

        if (applicationResult.error) {
          throw applicationResult.error;
        }

        setApplication(applicationResult.data);

        const cityResult = await supabase
          .from("cities")
          .select("id,name")
          .eq("slug", "barra-da-estiva")
          .single();

        if (cityResult.error) {
          throw cityResult.error;
        }

        setCity(cityResult.data);

        const categoryResult = await supabase
          .from("categories")
          .select("id,name")
          .eq("active", true)
          .order("sort_order");

        if (categoryResult.error) {
          throw categoryResult.error;
        }

        setCategories(categoryResult.data || []);

        setForm(previous => ({
          ...previous,
          responsible_name:
            profileResult.data.full_name || "",
          phone: profileResult.data.phone || "",
          email: user.email || ""
        }));

      } catch (err) {
        setError(
          "Não foi possível carregar o cadastro."
        );
      } finally {
        setLoading(false);
      }
    }

    initialize();
  }, []);

  function updateField(event) {
    const {
      name,
      value,
      type,
      checked
    } = event.target;

    setForm(previous => ({
      ...previous,
      [name]: type === "checkbox"
        ? checked
        : value
    }));
  }

  async function submitApplication(event) {
    event.preventDefault();

    if (saving) return;

    setError("");

    if (
      !user ||
      !profile ||
      !city ||
      profile.active !== true ||
      profile.role !== "buyer" ||
      profile.city_id !== city.id
    ) {
      setError(
        "Sua conta não está habilitada para este cadastro."
      );
      return;
    }

    if (!confirmed) {
      setError(
        "Confirme que as informações são verdadeiras."
      );
      return;
    }

    const documentNumber = form.document_number
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "");

    const validDocument =
      form.document_type === "CPF"
        ? /^[0-9]{11}$/.test(documentNumber)
        : /^[A-Z0-9]{12}[0-9]{2}$/.test(documentNumber);

    if (!validDocument) {
      setError(
        "Informe um CPF ou CNPJ no formato correto."
      );
      return;
    }

    const phone = form.phone.replace(/\D/g, "");

    if (phone.length < 10 || phone.length > 11) {
      setError(
        "Informe um WhatsApp válido com DDD."
      );
      return;
    }

    const postalCode = form.postal_code
      .replace(/\D/g, "");

    if (postalCode && postalCode.length !== 8) {
      setError("Informe um CEP válido.");
      return;
    }

    const payload = {
      ...form,
      user_id: user.id,
      city_id: city.id,
      document_number: documentNumber,
      phone,
      postal_code: postalCode || null,
      responsible_name: form.responsible_name.trim(),
      business_name: form.business_name.trim(),
      description: form.description.trim(),
      address: form.address.trim(),
      address_number: form.address_number.trim(),
      neighborhood: form.neighborhood.trim(),
      complement: form.complement.trim() || null,
      instagram: form.instagram.trim() || null,
      email: form.email.trim()
    };

    const requiredFields = [
      "responsible_name",
      "business_name",
      "description",
      "address",
      "address_number",
      "neighborhood",
      "email",
      "category_id"
    ];

    if (requiredFields.some(field => !payload[field])) {
      setError("Preencha todos os campos obrigatórios.");
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase
        .from("seller_applications")
        .insert(payload)
        .select("id,status,business_name,rejection_reason")
        .single();

      if (error) throw error;

      setApplication(data);

      window.scrollTo({
        top: 0,
        behavior: "smooth"
      });

    } catch (err) {
      setError(
        err.code === "23505"
          ? "Você já possui uma solicitação cadastrada. Atualize a página."
          : "Não foi possível enviar a solicitação. Tente novamente."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="seller-register">

      <style jsx>{`
        .seller-register {
          background: #F4F6F8;
          min-height: 100vh;
          color: #082442;
        }

        .register-header {
          background: #082442;
          padding: 35px 24px;
          color: white;
        }

        .header-content {
          max-width: 900px;
          margin: auto;
        }

        .register-logo {
          color: #FF7900;
          font-size: 34px;
          font-weight: 800;
          letter-spacing: -2px;
        }

        .register-header h1 {
          margin: 25px 0 10px;
          font-size: 32px;
        }

        .register-header p {
          color: #D6E0EA;
          line-height: 1.6;
        }

        .register-container {
          max-width: 900px;
          margin: auto;
          padding: 30px 20px 60px;
        }

        .register-card {
          background: white;
          border: 1px solid #E2E8F0;
          border-radius: 16px;
          padding: 30px;
          margin-bottom: 24px;
        }

        .register-card h2 {
          font-size: 21px;
          margin: 0 0 25px;
        }

        .fields-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 20px;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .full {
          grid-column: 1 / -1;
        }

        .field label {
          font-size: 14px;
          font-weight: 600;
        }

        .field input,
        .field select,
        .field textarea {
          width: 100%;
          box-sizing: border-box;
          border: 1px solid #CBD5E1;
          border-radius: 8px;
          padding: 13px;
          background: white;
          color: #082442;
          font-size: 15px;
          outline: none;
        }

        .field input:focus,
        .field select:focus,
        .field textarea:focus {
          border-color: #FF7900;
        }

        .field input:disabled {
          background: #F4F6F8;
        }

        .field textarea {
          min-height: 120px;
          resize: vertical;
        }

        .checkbox-field {
          display: flex;
          align-items: center;
          gap: 10px;
          line-height: 1.5;
          font-size: 14px;
        }

        .checkbox-field input {
          width: 18px;
          height: 18px;
          accent-color: #FF7900;
          flex-shrink: 0;
        }

        .register-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: #FF7900;
          color: white;
          border: none;
          border-radius: 9px;
          padding: 16px 25px;
          font-size: 15px;
          font-weight: 700;
          cursor: pointer;
          text-decoration: none;
        }

        .register-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .submit-button {
          width: 100%;
          margin-top: 25px;
        }

        .register-error {
          background: #FEF2F2;
          color: #B91C1C;
          padding: 16px;
          border-radius: 8px;
          margin: 20px 0;
          line-height: 1.6;
        }

        .status-card {
          text-align: center;
          padding: 40px 25px;
        }

        .status-card p {
          color: #64748B;
          line-height: 1.7;
          margin: 15px 0 25px;
        }

        .status-label {
          display: inline-block;
          padding: 10px 18px;
          border-radius: 8px;
          font-weight: 700;
          background: #FFF0E0;
          color: #B45309;
        }

        .status-approved {
          background: #DCFCE7;
          color: #166534;
        }

        .status-rejected,
        .status-suspended {
          background: #FEE2E2;
          color: #991B1B;
        }

        .privacy-note {
          color: #64748B;
          font-size: 13px;
          line-height: 1.6;
          margin-top: 20px;
        }

        @media (max-width: 650px) {
          .fields-grid {
            grid-template-columns: 1fr;
          }

          .register-card {
            padding: 22px 18px;
          }

          .register-header h1 {
            font-size: 26px;
          }
        }
      `}</style>

      <header className="register-header">
        <div className="header-content">

          <Link href="/">
            <span className="register-logo">
              alcance.
            </span>
          </Link>

          <h1>Cadastro de vendedor</h1>

          <p>
            Dê o primeiro passo para vender
            na Alcance.
          </p>

        </div>
      </header>

      <div className="register-container">

        {loading ? (

          <div className="register-card">
            Carregando cadastro...
          </div>

        ) : !user ? (

          <div className="register-card status-card">

            <h2>Entre na sua conta</h2>

            <p>
              Você precisa estar cadastrado
              na Alcance para solicitar
              seu cadastro de vendedor.
            </p>

            <Link
              href="/login"
              className="register-button"
            >
              Fazer login
            </Link>

            <p>
              Ainda não possui uma conta?
              {" "}
              <Link href="/cadastro">
                Cadastre-se
              </Link>
            </p>

          </div>

        ) : application ? (

          <div className="register-card status-card">

            <h2>Minha solicitação</h2>

            <p>{application.business_name}</p>

            <span className={
              `status-label status-${application.status}`
            }>
              {statuses[application.status]}
            </span>

            <p>
              {application.status === "pending"
                ? "Recebemos sua solicitação. Aguarde a análise da nossa equipe."
                : application.status === "approved"
                  ? "Seu cadastro de vendedor foi aprovado!"
                  : "Entre em contato com a administração para mais informações."}
            </p>

            {application.rejection_reason && (
              <p>
                <strong>Motivo:</strong>
                {" "}
                {application.rejection_reason}
              </p>
            )}

            <Link
              href="/"
              className="register-button"
            >
              Voltar ao marketplace
            </Link>

          </div>

        ) : !profile ||
          !city ||
          !profile.active ||
          profile.role !== "buyer" ||
          profile.city_id !== city.id ? (

          <div className="register-card status-card">

            <h2>Cadastro indisponível</h2>

            <p>
              Sua conta não está habilitada
              para solicitar o cadastro de vendedor.
            </p>

            {error && <p>{error}</p>}

            <Link
              href="/"
              className="register-button"
            >
              Voltar ao marketplace
            </Link>

          </div>

        ) : (

          <form onSubmit={submitApplication}>

            <section className="register-card">

              <h2>1. Dados do responsável</h2>

              <div className="fields-grid">

                <div className="field full">
                  <label>Nome completo *</label>
                  <input
                    name="responsible_name"
                    value={form.responsible_name}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="field">
                  <label>Tipo de documento *</label>

                  <select
                    name="document_type"
                    value={form.document_type}
                    onChange={event => {
                      setForm(previous => ({
                        ...previous,
                        document_type: event.target.value,
                        document_number: ""
                      }));
                    }}
                  >
                    <option value="CPF">CPF</option>
                    <option value="CNPJ">CNPJ</option>
                  </select>
                </div>

                <div className="field">
                  <label>
                    Número do {form.document_type} *
                  </label>

                  <input
                    name="document_number"
                    value={form.document_number}
                    onChange={updateField}
                    maxLength={18}
                    required
                  />
                </div>

                <div className="field">
                  <label>WhatsApp *</label>
                  <input
                    type="tel"
                    name="phone"
                    value={form.phone}
                    onChange={updateField}
                    placeholder="(77) 99999-9999"
                    required
                  />
                </div>

                <div className="field">
                  <label>E-mail *</label>
                  <input
                    type="email"
                    name="email"
                    value={form.email}
                    onChange={updateField}
                    required
                  />
                </div>

              </div>

            </section>

            <section className="register-card">

              <h2>2. Dados comerciais</h2>

              <div className="fields-grid">

                <div className="field full">
                  <label>Nome do negócio *</label>

                  <input
                    name="business_name"
                    value={form.business_name}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="field">
                  <label>Categoria comercial *</label>

                  <select
                    name="category_id"
                    value={form.category_id}
                    onChange={updateField}
                    required
                  >
                    <option value="">
                      Selecione uma categoria
                    </option>

                    {categories.map(category => (
                      <option
                        key={category.id}
                        value={category.id}
                      >
                        {category.name}
                      </option>
                    ))}

                  </select>
                </div>

                <div className="field">
                  <label>Instagram comercial</label>

                  <input
                    name="instagram"
                    value={form.instagram}
                    onChange={updateField}
                    placeholder="@sualoja"
                  />
                </div>

                <div className="field full">
                  <label>Descrição do negócio *</label>

                  <textarea
                    name="description"
                    value={form.description}
                    onChange={updateField}
                    placeholder="Conte um pouco sobre seu negócio..."
                    required
                  />
                </div>

                <label className="checkbox-field full">

                  <input
                    type="checkbox"
                    name="has_physical_store"
                    checked={form.has_physical_store}
                    onChange={updateField}
                  />

                  Possuo loja física

                </label>

              </div>

            </section>

            <section className="register-card">

              <h2>3. Endereço comercial</h2>

              <div className="fields-grid">

                <div className="field full">
                  <label>Cidade</label>

                  <input
                    value="Barra da Estiva - BA"
                    disabled
                  />
                </div>

                <div className="field">
                  <label>CEP</label>

                  <input
                    name="postal_code"
                    value={form.postal_code}
                    onChange={updateField}
                    placeholder="00000-000"
                    maxLength={9}
                  />
                </div>

                <div className="field">
                  <label>Bairro *</label>

                  <input
                    name="neighborhood"
                    value={form.neighborhood}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="field">
                  <label>Rua *</label>

                  <input
                    name="address"
                    value={form.address}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="field">
                  <label>Número *</label>

                  <input
                    name="address_number"
                    value={form.address_number}
                    onChange={updateField}
                    required
                  />
                </div>

                <div className="field full">
                  <label>Complemento</label>

                  <input
                    name="complement"
                    value={form.complement}
                    onChange={updateField}
                  />
                </div>

              </div>

            </section>

            <section className="register-card">

              <h2>4. Confirmação</h2>

              <label className="checkbox-field">

                <input
                  type="checkbox"
                  checked={confirmed}
                  onChange={event =>
                    setConfirmed(event.target.checked)
                  }
                  required
                />

                Confirmo que as informações
                fornecidas são verdadeiras.

              </label>

              <p className="privacy-note">
                Os dados cadastrais serão utilizados
                para análise da solicitação de vendedor.
                Seu CPF ou CNPJ não será exibido
                publicamente neste cadastro.
              </p>

              {error && (
                <div
                  className="register-error"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="register-button submit-button"
                disabled={saving}
              >
                {saving
                  ? "Enviando solicitação..."
                  : "Enviar solicitação de cadastro"}
              </button>

            </section>

          </form>

        )}

      </div>

    </main>
  );
}
