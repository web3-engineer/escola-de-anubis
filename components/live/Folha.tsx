"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconeFechar } from "./Icones";

/** Folha que sobe por cima da live. Fecha com Esc, com o × ou tocando fora. */
export function Folha({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const d = useRef<HTMLDialogElement>(null);
  useEffect(() => { const e = d.current; if (e && !e.open) e.showModal(); }, []);
  return (
    <dialog ref={d} className="live-folha" aria-label={titulo} onClose={aoFechar} onClick={(e) => { if (e.target === e.currentTarget) aoFechar(); }}>
      <div>
        <header className="flex items-center justify-between gap-3"><h2 className="font-titulo text-lg text-[#ffd884]">{titulo}</h2><button type="button" onClick={aoFechar} aria-label="Fechar" className="live-botao"><IconeFechar /></button></header>
        {children}
      </div>
    </dialog>
  );
}
