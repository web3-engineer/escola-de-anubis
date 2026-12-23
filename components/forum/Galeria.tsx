"use client";

import { useRef, useState } from "react";
import type { Foto } from "@/lib/forum/tipos";
import { IconeCoracao, IconeVoltar } from "./Icones";

/** As proporções que cabem bem no feed: do retrato 4:5 à paisagem larga. */
const caber = (p: number | null) => Math.min(1.91, Math.max(0.8, p ?? 1));

/** As fotos da publicação, de passar o dedo. Dois toques ressoam. */
export function Galeria({ fotos, autor, aoTocarDuas }: { fotos: Foto[]; autor: string; aoTocarDuas: () => void }) {
  const trilho = useRef<HTMLDivElement>(null);
  const ultimoToque = useRef(0);
  const [atual, setAtual] = useState(0);
  const [pulsos, setPulsos] = useState(0);
  const ir = (i: number) => trilho.current?.scrollTo({ left: i * trilho.current.clientWidth, behavior: "smooth" });
  return (
    <div className="relative">
      <div
        ref={trilho}
        role="group"
        aria-label={fotos.length > 1 ? `${fotos.length} fotos de ${autor}` : undefined}
        className="galeria"
        // A primeira foto dá a altura; as outras se encaixam nela, sem a página pular ao passar.
        style={{ aspectRatio: caber(fotos[0]!.proporcao) }}
        onScroll={(e) => setAtual(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
        onClick={(e) => {
          if (e.timeStamp - ultimoToque.current < 320) {
            ultimoToque.current = 0;
            setPulsos((n) => n + 1);
            aoTocarDuas();
          } else ultimoToque.current = e.timeStamp;
        }}
      >
        {fotos.map((f, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={f.url} src={f.url} alt={`Foto ${fotos.length > 1 ? `${i + 1} ` : ""}de ${autor}`} loading="lazy" draggable={false} />
        ))}
      </div>
      {pulsos > 0 && <span key={pulsos} aria-hidden className="galeria-pulso"><IconeCoracao cheio /></span>}
      {fotos.length > 1 && (
        <>
          <span aria-hidden className="absolute top-3 right-3 rounded-full bg-black/60 px-2.5 py-1 text-xs text-white">{atual + 1}/{fotos.length}</span>
          {atual > 0 && <button type="button" onClick={() => ir(atual - 1)} aria-label="Foto anterior" className="galeria-seta left-3"><IconeVoltar /></button>}
          {atual < fotos.length - 1 && <button type="button" onClick={() => ir(atual + 1)} aria-label="Próxima foto" className="galeria-seta right-3 rotate-180"><IconeVoltar /></button>}
          <span aria-hidden className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
            {fotos.map((f, i) => <span key={f.url} className={`h-1.5 w-1.5 rounded-full transition-colors ${i === atual ? "bg-[#ffd884]" : "bg-white/50"}`} />)}
          </span>
        </>
      )}
    </div>
  );
}
