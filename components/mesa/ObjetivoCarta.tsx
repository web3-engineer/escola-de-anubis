"use client";

import { useState, useTransition } from "react";
import { marcarPratica } from "@/lib/ritual/acoes";

export type Objetivo = { id: string; dia: string; titulo: string; pratica: string; concluida: boolean };

/** Uma prática por tiragem; a conclusão é guardada na conta, não no aparelho. */
export function ObjetivoCarta({ objetivo, aoMudar }: { objetivo: Objetivo; aoMudar?: (valor: boolean) => void }) {
  const [concluida, setConcluida] = useState(objetivo.concluida);
  const [erro, setErro] = useState("");
  const [pendente, iniciar] = useTransition();
  function alternar() {
    const proxima = !concluida;
    setErro("");
    iniciar(async () => {
      try {
        const r = await marcarPratica(objetivo.id, objetivo.dia, proxima);
        if (!r.ok) return setErro(r.erro ?? "Não consegui guardar. Tente novamente.");
        setConcluida(proxima);
        aoMudar?.(proxima);
      } catch { setErro("Sem conexão. Tente novamente."); }
    });
  }
  return <article className="objetivo-carta">
    <p className="text-xs uppercase tracking-[.14em] text-ouro">{concluida ? "Objetivo concluído" : "Objetivo de hoje · pendente"}</p>
    <p className="mt-1 font-titulo text-sm text-pergaminho">{objetivo.titulo}</p>
    <p className="mt-2 font-leitura text-lg leading-snug text-pergaminho/95">{objetivo.pratica}</p>
    <button type="button" disabled={pendente} onClick={alternar} aria-pressed={concluida} className="mt-3 min-h-11 rounded-full border border-ouro/50 px-4 text-sm text-ouro disabled:opacity-60">{concluida ? "Marcar como pendente" : "Marcar como feito"}</button>
    {erro && <p role="alert" className="mt-2 text-sm text-brasa">{erro}</p>}
  </article>;
}
