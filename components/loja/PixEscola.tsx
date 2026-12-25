"use client";

import { useState } from "react";
import type { PixEscola as Pix } from "@/lib/loja/consultas";
import { mostrarPix } from "@/lib/loja/pix";

/** O cartão de doação, no alto das Recomendações. */
export function PixEscola({ pix }: { pix: Pix }) {
  const [aviso, setAviso] = useState("");
  async function copiar() {
    try {
      await navigator.clipboard.writeText(pix.chave);
      setAviso("Chave copiada. Agora é só colar no app do seu banco.");
    } catch {
      setAviso("Não consegui copiar. Toque e segure a chave para copiar.");
    }
  }
  return (
    <section aria-labelledby="doacao" className="vidro grid gap-x-8 gap-y-5 px-5 py-6 sm:grid-cols-[1fr_auto] sm:items-center sm:px-7">
      <div>
        <h2 id="doacao" className="font-titulo text-[1.25rem] text-ouro">Doe para a Escola</h2>
        <p className="mt-2 max-w-[46ch] font-leitura text-[1.15rem] leading-snug text-pergaminho/95">A Escola não ganha porcentagem sobre nenhuma venda dos membros. O que ajuda a manter a casa é a doação, de qualquer valor.</p>
      </div>
      <div className="min-w-0 sm:max-w-72">
        <p className="text-sm text-cinza">Chave Pix, em nome de {pix.nome}</p>
        <p className="mt-1 font-leitura text-[1.2rem] leading-snug break-all text-pergaminho select-all">{mostrarPix(pix.tipo, pix.chave)}</p>
        <button type="button" onClick={copiar} className="mt-3 h-11 w-full rounded-lg bg-ouro px-5 font-titulo text-[0.95rem] text-noite hover:brightness-110">Copiar chave Pix</button>
      </div>
      <p role="status" className="text-sm text-ouro empty:hidden sm:col-span-2">{aviso}</p>
    </section>
  );
}
