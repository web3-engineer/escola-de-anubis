"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { LivroAcervo } from "@/lib/acervo/indice";
import { IDIOMAS } from "@/lib/acervo/temas";
import { guardarDoAcervo, mensagemDaFalha } from "./enviar";

/** Livros do acervo livre: um toque põe o livro na estante e abre a ficha dele. */
export function ListaAcervo({ livros, naEstante }: { livros: LivroAcervo[]; naEstante: Record<string, string> }) {
  const router = useRouter();
  const [vindo, setVindo] = useState<{ id: string; texto: string } | null>(null);
  const [erro, setErro] = useState<{ id: string; texto: string } | null>(null);

  async function trazer(l: LivroAcervo) {
    setErro(null);
    try {
      const obra = await guardarDoAcervo(l, (texto) => setVindo({ id: l.id, texto }));
      router.push(`/biblioteca/textos/${obra}`);
    } catch (e) {
      setErro({ id: l.id, texto: mensagemDaFalha(e) });
      setVindo(null);
    }
  }

  return (
    <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
      {livros.map((l) => (
        <li key={l.id} className="flex items-center gap-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="font-leitura text-[1.2rem] leading-snug wrap-anywhere text-pergaminho">{l.titulo}</p>
            <p className="text-sm text-cinza">{l.autor}. {IDIOMAS[l.idioma]}.</p>
            {vindo?.id === l.id && <p role="status" className="text-sm text-ouro">{vindo.texto}</p>}
            {erro?.id === l.id && <p role="alert" className="text-sm text-[#e9a297]">{erro.texto}</p>}
          </div>
          {naEstante[l.id] ? (
            <Link href={`/biblioteca/textos/${naEstante[l.id]}`} className="shrink-0 px-2 py-2.5 text-ouro underline-offset-4 hover:underline">Na estante</Link>
          ) : (
            <button type="button" onClick={() => void trazer(l)} disabled={vindo !== null} aria-label={`Pôr na estante: ${l.titulo}`} className="shrink-0 border border-ouro/60 px-4 py-2.5 font-titulo text-[0.85rem] text-ouro transition-colors hover:bg-ouro/10 disabled:opacity-40">Pôr na estante</button>
          )}
        </li>
      ))}
    </ul>
  );
}
