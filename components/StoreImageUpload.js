"use client";

import {
  useEffect,
  useState,
  useRef
} from "react";

import {
  ImagePlus,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";

import { supabase } from "../lib/supabase";

const configuracoes = {
  logo: {
    bucket: "store-logos",
    campo: "logo_url",
    titulo: "Logo da loja",
    tamanho: "500 × 500 px",
    limite: 2 * 1024 * 1024,
    limiteTexto: "2 MB"
  },

  banner: {
    bucket: "store-banners",
    campo: "banner_url",
    titulo: "Banner da loja",
    tamanho: "1200 × 300 px",
    limite: 5 * 1024 * 1024,
    limiteTexto: "5 MB"
  }
};

const formatos = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp"
};

export default function StoreImageUpload({
  storeId,
  tipo = "logo",
  imagemAtual,
  onUploaded,
  disabled = false
}) {
  const config = configuracoes[tipo];

  const inputRef = useRef(null);

  const [preview, setPreview] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");

  useEffect(() => {
    let ativo = true;

    async function carregarImagem() {
      setPreview("");

      if (!imagemAtual) return;

      const { data, error } = await supabase
        .storage
        .from(config.bucket)
        .createSignedUrl(imagemAtual, 3600);

      if (!ativo) return;

      if (error) {
        setErro("Não foi possível carregar a imagem.");
        return;
      }

      setPreview(data.signedUrl);
    }

    carregarImagem();

    return () => {
      ativo = false;
    };

  }, [imagemAtual, config.bucket]);

  async function enviarImagem(event) {
    const arquivo = event.target.files?.[0];

    event.target.value = "";

    if (!arquivo || enviando || disabled) return;

    setErro("");
    setSucesso("");

    if (!storeId) {
      setErro("Loja não identificada.");
      return;
    }

    if (!formatos[arquivo.type]) {
      setErro(
        "Selecione uma imagem JPG, PNG ou WebP."
      );
      return;
    }

    if (
      arquivo.size === 0 ||
      arquivo.size > config.limite
    ) {
      setErro(
        `Selecione uma imagem válida de até ${config.limiteTexto}.`
      );
      return;
    }

    setEnviando(true);

    let caminho = null;
    let salvo = false;

    try {
      const extensao = formatos[arquivo.type];

      const identificador = crypto.randomUUID();

      caminho =
        `${storeId}/${tipo}-${identificador}.${extensao}`;

      const { error: uploadError } =
        await supabase
          .storage
          .from(config.bucket)
          .upload(caminho, arquivo, {
            contentType: arquivo.type,
            cacheControl: "3600",
            upsert: false
          });

      if (uploadError) throw uploadError;

      const {
        data: loja,
        error: updateError
      } = await supabase
        .from("stores")
        .update({
          [config.campo]: caminho
        })
        .eq("id", storeId)
        .select("*")
        .single();

      if (updateError) throw updateError;

      salvo = true;

      if (onUploaded) {
        onUploaded(loja);
      }

      const {
        data: imagem,
        error: urlError
      } = await supabase
        .storage
        .from(config.bucket)
        .createSignedUrl(caminho, 3600);

      if (!urlError) {
        setPreview(imagem.signedUrl);
      }

      setSucesso(
        "Imagem atualizada com sucesso!"
      );

    } catch (error) {
      if (caminho && !salvo) {
        await supabase
          .storage
          .from(config.bucket)
          .remove([caminho]);
      }

      setErro(
        salvo
          ? "Imagem salva. Atualize a página."
          : error.message ||
            "Não foi possível enviar a imagem."
      );

    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="store-image-upload">

      <style jsx>{`
        .store-image-upload {
          width: 100%;
          color: #082442;
        }

        .image-title {
          font-size: 16px;
          font-weight: 700;
          margin-bottom: 12px;
        }

        .image-preview {
          display: flex;
          align-items: center;
          justify-content: center;
          flex-direction: column;
          gap: 10px;
          background: #E8EDF3;
          border: 2px dashed #CBD5E1;
          border-radius: 12px;
          overflow: hidden;
          color: #64748B;
        }

        .image-preview.logo {
          width: 150px;
          height: 150px;
          max-width: 100%;
        }

        .image-preview.banner {
          width: 100%;
          aspect-ratio: 4 / 1;
          min-height: 120px;
        }

        .image-preview img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .upload-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          background: #FF7900;
          color: white;
          border: none;
          border-radius: 8px;
          padding: 12px 18px;
          font-weight: 700;
          cursor: pointer;
          margin-top: 14px;
        }

        .upload-button:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }

        .image-info {
          color: #64748B;
          font-size: 12px;
          line-height: 1.7;
          margin-top: 10px;
        }

        .upload-message {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px;
          border-radius: 8px;
          margin-top: 12px;
          font-size: 13px;
        }

        .upload-error {
          background: #FEE2E2;
          color: #991B1B;
        }

        .upload-success {
          background: #DCFCE7;
          color: #166534;
        }

        .hidden-input {
          display: none;
        }

        .spinning {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from {
            transform: rotate(0deg);
          }

          to {
            transform: rotate(360deg);
          }
        }
      `}</style>

      <div className="image-title">
        {config.titulo}
      </div>

      <div
        className={`image-preview ${tipo}`}
      >
        {preview ? (
          <img
            src={preview}
            alt={config.titulo}
          />
        ) : (
          <>
            <ImagePlus size={36} />
            <span>Sem imagem</span>
          </>
        )}
      </div>

      <input
        ref={inputRef}
        className="hidden-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={enviarImagem}
        disabled={disabled || enviando}
      />

      <button
        type="button"
        className="upload-button"
        disabled={disabled || enviando}
        onClick={() =>
          inputRef.current?.click()
        }
      >
        {enviando ? (
          <>
            <Loader2
              size={18}
              className="spinning"
            />
            Enviando imagem...
          </>
        ) : (
          <>
            <Upload size={18} />

            {imagemAtual
              ? "Alterar imagem"
              : "Adicionar imagem"}
          </>
        )}
      </button>

      <div className="image-info">
        Tamanho recomendado: {config.tamanho}
        <br />
        Formatos: JPG, PNG ou WebP
        <br />
        Tamanho máximo: {config.limiteTexto}
      </div>

      {erro && (
        <div
          className="upload-message upload-error"
          role="alert"
        >
          <AlertCircle size={18} />
          {erro}
        </div>
      )}

      {sucesso && (
        <div
          className="upload-message upload-success"
          role="status"
        >
          <CheckCircle2 size={18} />
          {sucesso}
        </div>
      )}

    </div>
  );
}
