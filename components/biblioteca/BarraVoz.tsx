"use client";

import Link from "next/link";
import { VELOCIDADES } from "@/lib/biblioteca/fila";
import type { useNarracao } from "./useNarracao";

/** Barra fixa da narração: ouvir, pausar, parágrafo anterior/próximo e velocidade. */
export function BarraVoz({ n, proximoCapitulo }: { n: ReturnType<typeof useNarracao>; proximoCapitulo?: string }) {
  const botao = "flex h-10 w-10 items-center justify-center border border-bronze/50 text-ouro transition-colors hover:border-ouro disabled:opacity-35";
  const proximaVel = VELOCIDADES[(VELOCIDADES.indexOf(n.velocidade as (typeof VELOCIDADES)[number]) + 1) % VELOCIDADES.length]!;
  return (
    <div className="fixed inset-x-0 bottom-[calc(4.25rem+env(safe-area-inset-bottom))] z-30 px-3 md:bottom-[calc(1rem+env(safe-area-inset-bottom))] md:left-[calc(var(--barra)+env(safe-area-inset-left))]">
      <div className="mx-auto flex max-w-3xl items-center gap-2 border border-bronze/40 bg-noite/95 px-3 py-2 shadow-[0_8px_30px_rgb(0_0_0/0.6)] backdrop-blur">
        <button type="button" className={botao} onClick={() => n.pular(-1)} disabled={!n.ativa} aria-label="Parágrafo anterior">⏮</button>
        <button type="button" className={`${botao} w-12 bg-sangue/40`} onClick={n.tocando ? n.pausar : n.retomar} aria-label={n.tocando ? "Pausar" : "Ouvir"}>
          {n.tocando ? "❚❚" : "▶"}
        </button>
        <button type="button" className={botao} onClick={() => n.pular(1)} disabled={!n.ativa} aria-label="Próximo parágrafo">⏭</button>
        <button type="button" className={`${botao} w-14 font-titulo text-[0.8rem]`} onClick={() => n.setVelocidade(proximaVel)} aria-label={`Velocidade ${n.velocidade}×; trocar para ${proximaVel}×`}>
          {String(n.velocidade).replace(".", ",")}×
        </button>
        <p className="ml-1 min-w-0 flex-1 truncate text-sm text-cinza" aria-live="polite">
          {n.fim && proximoCapitulo ? (
            <Link href={proximoCapitulo} className="text-ouro underline-offset-4 hover:underline">Próximo capítulo →</Link>
          ) : n.fim ? (
            "Fim do livro."
          ) : n.carregando ? (
            "Preparando a voz…"
          ) : n.ativa ? (
            <>
              {n.ativa.replace("-", ":")}
              {n.vozSimples && " · voz simples"}
            </>
          ) : (
            "Ouvir este capítulo na voz da Escola"
          )}
        </p>
      </div>
    </div>
  );
}
