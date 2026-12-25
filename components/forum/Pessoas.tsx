"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buscarPessoas } from "@/lib/forum/acoes";
import { NEFERTITE } from "@/lib/forum/casa";
import { mostrarInteresses } from "@/lib/forum/interesses";
import type { Pessoa } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { IconeMensagens } from "@/components/nav/icones";
import { Avatar } from "./Avatar";

/** Encontrar gente da tribo pelo nome; antes de digitar, quem combina com os interesses da pessoa. */
export function Pessoas({ sugestoes, meus }: { sugestoes: Pessoa[]; meus: string[] }) {
  const [termo, setTermo] = useState("");
  const [achados, setAchados] = useState<{ termo: string; pessoas: Pessoa[]; erro?: string } | null>(null);
  const t = termo.trim();
  const buscando = t.length >= 2;
  useEffect(() => {
    if (!buscando) return;
    let vivo = true;
    const espera = setTimeout(async () => {
      const r = await chamarServidor(() => buscarPessoas(t));
      if (vivo) setAchados(r.ok ? { termo: t, pessoas: r.valor } : { termo: t, pessoas: [], erro: r.erro });
    }, 250);
    return () => { vivo = false; clearTimeout(espera); };
  }, [t, buscando]);
  const lista = buscando ? (achados?.pessoas ?? []) : sugestoes;
  const pronto = !buscando || achados?.termo === t;

  return (
    <div>
      <label htmlFor="busca-pessoa" className="sr-only">Buscar pelo nome</label>
      <input id="busca-pessoa" type="search" value={termo} onChange={(e) => setTermo(e.target.value)} maxLength={60} autoComplete="off" placeholder="Buscar pelo nome" className="campo-busca w-full rounded-full border border-bronze/45 bg-transparent px-5 py-3 text-lg text-pergaminho placeholder:text-cinza focus:border-ouro focus:outline-none" />
      <h2 className="mt-7 mb-2 font-titulo text-lg text-ouro">{buscando ? "Encontrados" : "Quem combina com você"}</h2>
      {lista.length > 0 ? (
        <ul className="divide-y divide-bronze/20">
          {lista.map((p) => {
            const comuns = mostrarInteresses(p.interesses, meus);
            return (
              <li key={p.id} className="flex items-center gap-4 py-3">
                <Link href={`/membro/${p.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <Avatar nome={p.nome_exibicao} url={p.avatar_url} tamanho={52} />
                  <span className="min-w-0">
                    <span className="block truncate font-titulo text-pergaminho">{p.nome_exibicao}</span>
                    {comuns.length > 0 && <span className="block truncate text-sm text-cinza">{comuns.slice(0, 3).map((i) => i.nome).join(", ")}</span>}
                  </span>
                </Link>
                {/* O nome é só dela, e ninguém lê a caixa dessa conta. */}
                {p.nome_exibicao !== NEFERTITE && <Link href={`/mensagens/com/${p.id}`} aria-label={`Escrever para ${p.nome_exibicao}`} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-bronze/40 text-ouro hover:border-ouro"><IconeMensagens tamanho={20} /></Link>}
              </li>
            );
          })}
        </ul>
      ) : (
        <p role="status" className="py-6 font-leitura text-lg text-cinza italic">
          {!pronto ? "Procurando…" : achados?.erro && buscando ? achados.erro : buscando ? "Ninguém com esse nome." : "Ainda não há ninguém novo para sugerir. Busque pelo nome."}
        </p>
      )}
    </div>
  );
}
