"use client";

import { useEffect, useState } from "react";
import {
  Users,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  ShieldCheck,
  UserCircle
} from "lucide-react";

import { supabase } from "../../../lib/supabase";

const nomesPerfis = {
  buyer: "Comprador",
  seller: "Vendedor",
  admin: "Administrador"
};

export default function AdminUsuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [busca, setBusca] = useState("");
  const [perfil, setPerfil] = useState("todos");
  const [status, setStatus] = useState("todos");
  const [loading, setLoading] = useState(true);
  const [salvando, setSalvando] = useState(null);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");

  async function carregarUsuarios() {
    setLoading(true);
    setErro("");

    try {
      const { data: admin, error: adminError } =
        await supabase.rpc("is_admin");

      if (adminError || admin !== true) {
        throw new Error("Acesso não autorizado.");
      }

      const { data, error } = await supabase
        .from("profiles")
        .select("id, full_name, phone, role, active, created_at")
        .order("created_at", { ascending: false });

      if (error) throw error;

      setUsuarios(data || []);

    } catch (error) {
      setUsuarios([]);
      setErro(error.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    carregarUsuarios();
  }, []);

  async function alterarStatus(usuario) {
    if (usuario.role === "admin") return;

    const novoStatus = !usuario.active;

    const confirmado = window.confirm(
      `Deseja ${novoStatus ? "ativar" : "desativar"} a conta de ${usuario.full_name}?`
    );

    if (!confirmado) return;

    setSalvando(usuario.id);
    setErro("");
    setMensagem("");

    try {
      const { error } = await supabase.rpc(
        "admin_set_user_status",
        {
          p_user_id: usuario.id,
          p_active: novoStatus
        }
      );

      if (error) throw error;

      setUsuarios((lista) =>
        lista.map((item) =>
          item.id === usuario.id
            ? { ...item, active: novoStatus }
            : item
        )
      );

      setMensagem(
        novoStatus
          ? "Perfil ativado com sucesso!"
          : "Perfil desativado com sucesso!"
      );

    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(null);
    }
  }

  const ativos = usuarios.filter(
    (usuario) => usuario.active
  ).length;

  const inativos = usuarios.length - ativos;

  const usuariosFiltrados = usuarios.filter((usuario) => {
    const termo = busca.trim().toLowerCase();

    const correspondeBusca =
      (usuario.full_name || "")
        .toLowerCase()
        .includes(termo) ||
      (usuario.phone || "").includes(termo);

    const correspondePerfil =
      perfil === "todos" || usuario.role === perfil;

    const correspondeStatus =
      status === "todos" ||
      (status === "ativos" && usuario.active) ||
      (status === "inativos" && !usuario.active);

    return (
      correspondeBusca &&
      correspondePerfil &&
      correspondeStatus
    );
  });

  const indicadores = [
    {
      titulo: "Total de usuários",
      valor: usuarios.length,
      icon: Users
    },
    {
      titulo: "Contas ativas",
      valor: ativos,
      icon: UserCheck
    },
    {
      titulo: "Contas inativas",
      valor: inativos,
      icon: UserX
    }
  ];

  return (
    <div className="usuarios-page">

      <div className="dashboard-heading">
        <div>
          <h1>Gerenciamento de usuários</h1>
          <p>
            Gerencie os usuários cadastrados na Alcance.
          </p>
        </div>

        <button
          className="dashboard-refresh"
          onClick={carregarUsuarios}
          disabled={loading || salvando !== null}
        >
          <RefreshCw size={17} />
          Atualizar
        </button>
      </div>

      {erro && (
        <div className="auth-error" role="alert">
          {erro}
        </div>
      )}

      {mensagem && (
        <div className="usuarios-success" role="status">
          {mensagem}
        </div>
      )}

      <div className="usuarios-indicadores">
        {indicadores.map((item) => {
          const Icon = item.icon;

          return (
            <div
              className="dashboard-card"
              key={item.titulo}
            >
              <div className="dashboard-card-icon">
                <Icon size={24} />
              </div>

              <p>{item.titulo}</p>

              <h2>
                {loading || erro ? "—" : item.valor}
              </h2>
            </div>
          );
        })}
      </div>

      <section className="usuarios-panel">

        <div className="usuarios-filtros">

          <div className="usuarios-search">
            <Search size={19} />

            <input
              type="search"
              aria-label="Pesquisar usuário"
              placeholder="Pesquisar por nome ou telefone..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>

          <select
            aria-label="Filtrar perfil"
            value={perfil}
            onChange={(e) => setPerfil(e.target.value)}
          >
            <option value="todos">Todos os perfis</option>
            <option value="buyer">Compradores</option>
            <option value="seller">Vendedores</option>
            <option value="admin">Administradores</option>
          </select>

          <select
            aria-label="Filtrar status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="todos">Todos os status</option>
            <option value="ativos">Ativos</option>
            <option value="inativos">Inativos</option>
          </select>

        </div>

        <div className="usuarios-table-wrapper">

          <table className="usuarios-table">

            <thead>
              <tr>
                <th>Usuário</th>
                <th>Telefone</th>
                <th>Perfil</th>
                <th>Status</th>
                <th>Cadastro</th>
                <th>Ações</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan={6}>
                    Carregando usuários...
                  </td>
                </tr>
              ) : usuariosFiltrados.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              ) : (
                usuariosFiltrados.map((usuario) => (
                  <tr key={usuario.id}>

                    <td>
                      <div className="usuarios-nome">
                        <UserCircle size={30} />
                        <strong>
                          {usuario.full_name || "Sem nome"}
                        </strong>
                      </div>
                    </td>

                    <td>{usuario.phone || "—"}</td>

                    <td>
                      <span
                        className={`usuarios-role role-${usuario.role}`}
                      >
                        {nomesPerfis[usuario.role]}
                      </span>
                    </td>

                    <td>
                      <span
                        className={
                          usuario.active
                            ? "usuarios-status status-ativo"
                            : "usuarios-status status-inativo"
                        }
                      >
                        {usuario.active ? "Ativo" : "Inativo"}
                      </span>
                    </td>

                    <td>
                      {new Date(
                        usuario.created_at
                      ).toLocaleDateString("pt-BR", {
                        timeZone: "America/Bahia"
                      })}
                    </td>

                    <td>
                      {usuario.role === "admin" ? (
                        <span className="usuarios-protegido">
                          <ShieldCheck size={16} />
                          Protegido
                        </span>
                      ) : (
                        <button
                          className={
                            usuario.active
                              ? "usuarios-action desativar"
                              : "usuarios-action ativar"
                          }
                          disabled={salvando !== null}
                          onClick={() => alterarStatus(usuario)}
                        >
                          {salvando === usuario.id
                            ? "Salvando..."
                            : usuario.active
                            ? "Desativar"
                            : "Ativar"}
                        </button>
                      )}
                    </td>

                  </tr>
                ))
              )}

            </tbody>

          </table>

        </div>

        <div className="usuarios-footer">
          Exibindo {usuariosFiltrados.length} de{" "}
          {usuarios.length} usuários.
        </div>

      </section>

    </div>
  );
}
