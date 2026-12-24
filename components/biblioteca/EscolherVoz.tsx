"use client";

import { useEffect, useRef, useState } from "react";
import { vozPara, VOZES, type VozId } from "@/lib/voz/vozes";
import { IconeVoz } from "./icones";

/** Quem lê o livro: tocar num nome escolhe a voz e, com a leitura parada, mostra como ela soa. */
export function EscolherVoz({ voz, idioma, aoEscolher, narrando }: { voz: VozId; idioma: string; aoEscolher: (v: VozId) => void; narrando: boolean }) {
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const amostra = useRef<HTMLAudioElement | null>(null);
  const doIdioma = VOZES.filter((v) => vozPara(v.id, idioma) === v.id);
  const atual = vozPara(voz, idioma);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => !caixa.current?.contains(e.target as Node) && setAberto(false);
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && setAberto(false);
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", tecla);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", tecla);
      amostra.current?.pause();
    };
  }, [aberto]);

  function escolher(v: VozId) {
    aoEscolher(v);
    if (narrando) return;
    amostra.current ??= new Audio();
    amostra.current.src = `/vozes/${v}.mp3`;
    void amostra.current.play().catch(() => {});
  }

  return (
    <div ref={caixa}>
      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-label={`Voz: ${doIdioma.find((v) => v.id === atual)?.nome}. Trocar`} title="Escolher a voz" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ouro transition-colors hover:bg-ouro/15 aria-expanded:bg-ouro/20">
        <IconeVoz />
      </button>
      {aberto && (
        <div className="lista-vozes" role="radiogroup" aria-label="Voz da leitura">
          {doIdioma.map((v) => (
            <button key={v.id} type="button" role="radio" aria-checked={v.id === atual} onClick={() => escolher(v.id)} className="flex w-full items-baseline gap-3 rounded-lg px-4 py-2.5 text-left transition-colors hover:bg-ouro/10 aria-checked:bg-ouro/15">
              <span className="font-titulo text-[1.05rem] text-ouro">{v.nome}</span>
              <span className="flex-1 font-leitura text-[1.02rem] text-pergaminho/90 italic">{v.tom}</span>
              {v.id === atual && <span aria-hidden className="text-ouro">✓</span>}
            </button>
          ))}
          <p className="px-4 pt-2 pb-1 text-[0.8rem] leading-snug text-cinza">Vozes geradas por computador, no servidor da Escola.</p>
        </div>
      )}
    </div>
  );
}
