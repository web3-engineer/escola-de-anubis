"use client";

import { useState, useTransition } from "react";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import type { Fonte } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { descartarRascunho, publicarRascunho, type Resposta } from "@/lib/testemunha/acoes";

const dominio = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; } };

/** Um rascunho: o texto para corrigir, as fontes para conferir, e a decisão. */
export function Rascunho({ id, texto: original, fontes, quando }: { id: string; texto: string; fontes: Fonte[]; quando: string }) {
  const [texto, setTexto] = useState(original);
  const [ficam, setFicam] = useState(() => fontes.map((f) => f.url));
  const [erro, setErro] = useState<string>();
  const [fazendo, setFazendo] = useState<"publicar" | "descartar">();
  const [indo, iniciar] = useTransition();
  const agir = (qual: "publicar" | "descartar", acao: () => Promise<Resposta>) => {
    setFazendo(qual);
    iniciar(async () => { const r = await chamarServidor(acao); setErro(r.ok ? r.valor.erro : "Sem conexão. Tente de novo."); });
  };
  return (
    <Painel as="article">
      <p className="text-sm text-cinza">Escrito em {quando}</p>
      <label htmlFor={`t-${id}`} className="sr-only">Texto da publicação</label>
      <textarea id={`t-${id}`} value={texto} onChange={(e) => setTexto(e.target.value)} disabled={indo} maxLength={8000} rows={8} className="campo-cresce-longo mt-3 w-full border border-bronze/40 bg-transparent px-4 py-3 font-leitura text-[1.2rem] leading-relaxed text-pergaminho focus:border-ouro focus:outline-none" />
      <fieldset className="mt-5" disabled={indo}>
        <legend className="font-titulo text-[1rem] text-ouro">Fontes</legend>
        <p className="text-sm text-cinza">Abra para conferir. Desmarque a que não vale mais para o texto.</p>
        <ul className="mt-2">
          {fontes.map((f) => (
            <li key={f.url} className="flex items-start gap-3 border-b border-bronze/20 py-2.5 last:border-0">
              <input type="checkbox" checked={ficam.includes(f.url)} onChange={(e) => setFicam((l) => (e.target.checked ? [...l, f.url] : l.filter((u) => u !== f.url)))} aria-label={`Usar a fonte ${f.veiculo}: ${f.titulo}`} className="mt-1 h-5 w-5 shrink-0 accent-[#c9a24d]" />
              <a href={f.url} target="_blank" rel="noopener noreferrer nofollow" className="min-w-0 flex-1 text-pergaminho hover:text-ouro"><span className="block wrap-anywhere underline decoration-bronze/60 underline-offset-4">{f.titulo}</span><span className="text-sm text-cinza">{f.veiculo}, {dominio(f.url)}</span></a>
            </li>
          ))}
        </ul>
      </fieldset>
      <Erro>{erro}</Erro>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Botao type="button" disabled={indo || !texto.trim() || ficam.length === 0} onClick={() => agir("publicar", () => publicarRascunho(id, texto, ficam))}>{indo && fazendo === "publicar" ? "Publicando…" : "Publicar"}</Botao>
        <Botao type="button" variante="sutil" disabled={indo} onClick={() => { if (confirm("Descartar este rascunho? Ele não volta.")) agir("descartar", () => descartarRascunho(id)); }}>{indo && fazendo === "descartar" ? "Descartando…" : "Descartar"}</Botao>
        {ficam.length === 0 && <p className="text-sm text-cinza">Deixe ao menos uma fonte para publicar.</p>}
      </div>
    </Painel>
  );
}
