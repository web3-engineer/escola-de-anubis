"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { IDIOMAS } from "@/lib/acervo/temas";

/** Título ou autor, e a língua. A resposta aparece logo abaixo, sem voltar ao topo da página. */
export function BuscaAcervo({ q, idioma, tema }: { q: string; idioma: string; tema?: string }) {
  const router = useRouter();
  const [buscando, iniciar] = useTransition();
  return (
    <form
      action="/biblioteca/meus"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const p = new URLSearchParams([...f].flatMap(([k, v]) => (typeof v === "string" && v.trim() ? [[k, v.trim()]] : [])));
        iniciar(() => router.push(`/biblioteca/meus?${p}#acervo`));
      }}
      className="mt-5 flex flex-wrap gap-3"
    >
      <input type="search" name="q" defaultValue={q} aria-label="Título ou autor" placeholder="Título ou autor" className="min-w-0 flex-[1_1_14rem] border border-bronze/50 bg-noite/60 px-4 py-3 font-leitura text-lg text-pergaminho placeholder:text-cinza" />
      <select name="idioma" defaultValue={idioma} aria-label="Língua" className="border border-bronze/50 bg-noite px-3 py-3 text-pergaminho">
        <option value="">Todas as línguas</option>
        {Object.entries(IDIOMAS).map(([k, nome]) => <option key={k} value={k}>{nome}</option>)}
      </select>
      {tema && <input type="hidden" name="tema" value={tema} />}
      <button disabled={buscando} className="border border-ouro/60 px-6 py-3 font-titulo text-[0.95rem] text-ouro hover:bg-ouro/10 disabled:opacity-60">{buscando ? "Buscando…" : "Buscar"}</button>
    </form>
  );
}
