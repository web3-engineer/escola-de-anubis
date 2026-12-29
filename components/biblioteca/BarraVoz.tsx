"use client";

import Link from "next/link";
import { VELOCIDADES } from "@/lib/biblioteca/fila";
import { TerraNaLeitura } from "@/components/ressonancia/TocadorDaTerra";
import { EscolherVoz } from "./EscolherVoz";
import { IconeAnterior, IconePausar, IconeProximo, IconeTocar } from "./icones";
import { PreparoDaVoz } from "./PreparoDaVoz";
import type { useNarracao } from "./useNarracao";

/** A narração numa pílula: parada, só "Ouvir"; tocando, pausar, pular e a velocidade. */
export function BarraVoz({ n, idioma, proximoCapitulo }: { idioma: string; n: ReturnType<typeof useNarracao>; proximoCapitulo?: string }) {
  const botao = "flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ouro transition-colors hover:bg-ouro/15 disabled:opacity-35";
  const proximaVel = VELOCIDADES[(VELOCIDADES.indexOf(n.velocidade as (typeof VELOCIDADES)[number]) + 1) % VELOCIDADES.length]!;
  const aviso = n.fim ? (proximoCapitulo ? null : "Fim do livro") : n.vozSimples && n.ativa ? "voz simples" : null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(.9rem+env(safe-area-inset-bottom))] z-30 flex justify-center px-3 md:left-[calc(var(--barra)+env(safe-area-inset-left))]">
      <div className="pilula-voz pointer-events-auto relative">
        {n.carregando && n.preparo && <PreparoDaVoz key={n.preparo.desde} {...n.preparo} />}
        {!n.ativa ? (
          <button type="button" onClick={n.retomar} aria-label="Ouvir este capítulo" className="flex h-11 items-center gap-2 rounded-full pr-3 pl-4 font-titulo text-[0.95rem] text-ouro transition-colors hover:bg-ouro/15">
            <IconeTocar /> Ouvir
          </button>
        ) : (
          <>
            <button type="button" className={botao} onClick={() => n.pular(-1)} aria-label="Trecho anterior"><IconeAnterior /></button>
            <button type="button" className={`${botao} bg-ouro/20`} onClick={n.tocando ? n.pausar : n.retomar} aria-label={n.tocando ? "Pausar" : "Ouvir"}>{n.tocando ? <IconePausar tamanho={20} /> : <IconeTocar tamanho={20} />}</button>
            <button type="button" className={botao} onClick={() => n.pular(1)} aria-label="Próximo trecho"><IconeProximo /></button>
            <button type="button" className={`${botao} font-titulo text-[0.85rem]`} onClick={() => n.setVelocidade(proximaVel)} aria-label={`Velocidade ${n.velocidade}×; trocar para ${proximaVel}×`}>{String(n.velocidade).replace(".", ",")}×</button>
          </>
        )}
        <TerraNaLeitura className={botao} />
        <EscolherVoz voz={n.voz} idioma={idioma} aoEscolher={n.trocarVoz} narrando={n.tocando} />
        <p className="text-sm whitespace-nowrap text-cinza not-empty:pr-4 not-empty:pl-1" aria-live="polite">
          {n.fim && proximoCapitulo ? <Link href={proximoCapitulo} className="text-ouro underline-offset-4 hover:underline">Próximo capítulo</Link> : aviso}
        </p>
      </div>
    </div>
  );
}
