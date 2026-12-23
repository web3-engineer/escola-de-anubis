"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Painel } from "@/components/ui/Painel";
import { contarVisita } from "@/lib/templo/visita";
import type { Palavra } from "@/lib/templo/palavras";

/** Cada entrada no Templo traz uma palavra diferente; quem quiser pede outra. */
export function PalavraDaVisita({ dia, palavras }: { dia: string; palavras: Palavra[] }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    // Conta uma vez por entrada (o modo estrito do React monta duas vezes: o relógio cancelado não conta).
    const t = setTimeout(() => setI(contarVisita(dia)), 0);
    return () => clearTimeout(t);
  }, [dia]);
  const p = palavras[i % palavras.length];
  if (!p) return null;
  return (
    <Painel as="article">
      <div key={p.texto} className="surgir" aria-live="polite">
        <h2 className="font-titulo text-[1.05rem] text-ouro">{p.rotulo}</h2>
        <p className="mt-2 font-leitura text-xl leading-relaxed text-pergaminho/95 italic">{p.texto}</p>
        {p.de && <p className="mt-1.5 text-sm text-cinza">{p.de}</p>}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm">
        <Link href={p.href} className="py-1.5 text-ouro underline-offset-4 hover:underline">{p.acao}</Link>
        {palavras.length > 1 && <button type="button" onClick={() => setI((n) => n + 1)} className="py-1.5 text-cinza hover:text-pergaminho">Receber outra</button>}
      </div>
    </Painel>
  );
}
