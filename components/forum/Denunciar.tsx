"use client";

import { useState, useTransition } from "react";
import { denunciar } from "@/lib/forum/acoes";

export function Denunciar({ alvoTipo, alvoId, aberto: inicial = false }: { alvoTipo: "post" | "comment" | "membro" | "mensagem" | "live" | "live_comentario" | "story"; alvoId: string; aberto?: boolean }) {
  const [aberto, setAberto] = useState(inicial);
  const [motivo, setMotivo] = useState("");
  const [feito, setFeito] = useState(false);
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  if (feito) return <p role="status" className="py-1.5 text-xs text-cinza">Denúncia enviada ao cuidador da Escola.</p>;
  if (!aberto) return <button type="button" onClick={() => setAberto(true)} className="py-1.5 text-xs text-cinza hover:text-pergaminho">Denunciar</button>;
  return (
    <div className="w-full space-y-1 text-left">
      <label className="sr-only" htmlFor={`motivo-${alvoId}`}>Motivo da denúncia</label>
      <input id={`motivo-${alvoId}`} value={motivo} onChange={(e) => setMotivo(e.target.value)} maxLength={1000} placeholder="O que aconteceu?" className="w-full border-b border-bronze/60 bg-transparent py-1 text-base text-pergaminho focus:border-ouro focus:outline-none" />
      <div className="flex gap-5 text-xs">
        <button
          type="button"
          disabled={enviando}
          onClick={() => iniciar(async () => {
            const r = await denunciar(alvoTipo, alvoId, motivo);
            if (r.erro) setErro(r.erro);
            else setFeito(true);
          })}
          className="py-2 text-brasa hover:underline"
        >
          Enviar denúncia
        </button>
        {!inicial && <button type="button" onClick={() => setAberto(false)} className="py-2 text-cinza">Cancelar</button>}
      </div>
      {erro && <p role="alert" className="text-xs text-[#e9a297]">{erro}</p>}
    </div>
  );
}
