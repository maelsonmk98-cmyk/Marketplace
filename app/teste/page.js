"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function Teste() {
  const [status, setStatus] = useState("Conectando...");
  const [categorias, setCategorias] = useState([]);
  const [cidades, setCidades] = useState([]);

  useEffect(() => {
    async function testarConexao() {
      try {
        const resultadoCidades = await supabase
          .from("cities")
          .select("*");

        const resultadoCategorias = await supabase
          .from("categories")
          .select("*")
          .order("sort_order");

        if (resultadoCidades.error) {
          throw resultadoCidades.error;
        }

        if (resultadoCategorias.error) {
          throw resultadoCategorias.error;
        }

        setCidades(resultadoCidades.data);
        setCategorias(resultadoCategorias.data);
        setStatus("Conectado com sucesso!");
      } catch (error) {
        setStatus("Erro: " + error.message);
      }
    }

    testarConexao();
  }, []);

  return (
    <main style={{ padding: "30px" }}>
      <h1>Alcance - Teste de conexão</h1>

      <p style={{ margin: "20px 0" }}>
        Status: {status}
      </p>

      <h2>Cidades ({cidades.length})</h2>

      {cidades.map((cidade) => (
        <p key={cidade.id}>
          {cidade.name} - {cidade.state}
        </p>
      ))}

      <h2 style={{ marginTop: "25px" }}>
        Categorias ({categorias.length})
      </h2>

      {categorias.map((categoria) => (
        <p key={categoria.id}>
          {categoria.name}
        </p>
      ))}
    </main>
  );
}
