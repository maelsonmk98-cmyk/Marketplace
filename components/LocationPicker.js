"use client";

import { useRef, useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import boundary from "../lib/barra-boundary.json";
import { classifyLocation } from "../lib/local-area.mjs";

const messages = {
  waiting: "Consultando sua localização…",
  inside: "Sua localização indica que você está em Barra da Estiva.",
  outside: "Sua localização indica que você está fora de Barra da Estiva. Você pode continuar explorando as lojas da cidade.",
  uncertain: "A precisão disponível não permite confirmar se você está dentro do município.",
  denied: "O acesso à localização está desativado. Você pode liberá-lo nas permissões do navegador ou continuar navegando.",
  failed: "Não foi possível obter sua posição. Confira a localização do aparelho e tente novamente.",
  unsupported: "Este navegador não disponibilizou o recurso de localização.",
};

export default function LocationPicker() {
  const dialog = useRef(null);
  const request = useRef(0);
  const [status, setStatus] = useState("");
  function locate() {
    if (!navigator.geolocation) return setStatus("unsupported");
    const id = ++request.current;
    setStatus("waiting");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request.current === id) setStatus(classifyLocation(coords, boundary.coordinates));
      },
      (error) => {
        if (request.current === id) setStatus(error.code === 1 ? "denied" : "failed");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  }
  return (
    <>
      <button type="button" className="location location-trigger" aria-haspopup="dialog"
        onClick={() => dialog.current.showModal()}>
        <MapPin size={19} aria-hidden="true" /> Barra da Estiva - BA <ChevronDown size={15} />
      </button>
      <dialog ref={dialog} className="card recovery-dialog location-dialog" aria-labelledby="location-title"
        onClose={() => { request.current++; setStatus(""); }}>
        <h2 id="location-title">Sua localização</h2>
        <p>Confira se você está em Barra da Estiva. A consulta usa a localização do aparelho apenas neste navegador.</p>
        <p role="status">{messages[status]}</p>
        <div className="commerce-actions">
          <button type="button" className="btn-primary" disabled={status === "waiting"} onClick={locate}>Usar minha localização</button>
          <button type="button" className="location-close" onClick={() => dialog.current.close()}>Fechar</button>
        </div>
      </dialog>
    </>
  );
}
