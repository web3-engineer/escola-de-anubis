"use client";

import { useEffect, useState } from "react";
import { IconeAnterior, IconePausar, IconeProximo, IconeTocar } from "@/components/biblioteca/icones";
import { VolumeNaPagina } from "./VolumeDaTerra";
import { alternarTerra, irPara, pularFaixa, tempoDaFaixa, tocarFaixa, useTocador } from "@/lib/ressonancia/tocador";

const relogio = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const hora = (iso: string) => new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

/** O tocador e a lista: a mais nova em cima, e outra nasce a cada cinco minutos. */
export function Musicas() {
  const { leitura, atual, tocando, falhou } = useTocador();
  const [t, setT] = useState(0);
  useEffect(() => {
    const ver = () => setT(tempoDaFaixa());
    ver();
    const i = setInterval(ver, 500);
    return () => clearInterval(i);
  }, [atual]);
  const faixas = leitura?.faixas ?? [];
  const mostra = atual ?? faixas[0];
  if (!mostra) return <p className="font-leitura text-[1.2rem] text-cinza">A primeira música está nascendo. Ela aparece aqui em instantes.</p>;
  const botao = "flex h-12 w-12 items-center justify-center rounded-full text-ouro transition-colors hover:bg-ouro/15";

  return (
    <div>
      <div className="text-center">
        <p className="font-titulo text-[1.45rem] text-pergaminho">{mostra.titulo}</p>
        <p className="font-leitura text-[1.15rem] text-cinza">{mostra.origem}, às {hora(mostra.criada)}</p>
        <div className="mt-4 flex items-center justify-center gap-4">
          <button type="button" className={botao} onClick={() => pularFaixa(-1)} aria-label="Música anterior" disabled={!atual}><IconeAnterior tamanho={22} /></button>
          <button type="button" onClick={alternarTerra} aria-label={tocando ? "Pausar" : "Tocar a música da Terra"} className="terra-tocar flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full" data-tocando={tocando}>
            {tocando ? <IconePausar tamanho={30} /> : <IconeTocar tamanho={30} />}
          </button>
          <button type="button" className={botao} onClick={() => pularFaixa(1)} aria-label="Próxima música" disabled={!atual}><IconeProximo tamanho={22} /></button>
        </div>
        <div className="mx-auto mt-4 flex max-w-md items-center gap-3 text-[0.9rem] text-cinza tabular-nums">
          <span className="w-9 text-right">{relogio(atual ? t : 0)}</span>
          <input type="range" min={0} max={mostra.dura} step={1} value={atual ? Math.min(t, mostra.dura) : 0} disabled={!atual} onChange={(e) => { irPara(Number(e.target.value)); setT(Number(e.target.value)); }} aria-label="Ponto da música" aria-valuetext={`${relogio(t)} de ${relogio(mostra.dura)}`} className="terra-trilho min-w-0 flex-1" style={{ "--p": `${((atual ? t : 0) / mostra.dura) * 100}%` } as React.CSSProperties} />
          <span className="w-9">{relogio(mostra.dura)}</span>
        </div>
        <VolumeNaPagina />
        <p role="status" className="mt-2 min-h-6 text-cinza">{falhou ? "O sinal caiu. Toque para tentar de novo." : ""}</p>
      </div>
      <ol className="mt-2 divide-y divide-bronze/20 border-t border-bronze/20">
        {faixas.map((f) => {
          const esta = f.id === atual?.id;
          return (
            <li key={f.id}>
              <button type="button" onClick={() => (esta ? alternarTerra() : tocarFaixa(f))} aria-current={esta || undefined} className={`flex w-full items-center gap-4 py-3 text-left transition-colors ${esta ? "text-ouro" : "text-pergaminho hover:text-ouro"}`}>
                <span className="w-12 shrink-0 text-cinza tabular-nums">{hora(f.criada)}</span>
                <span className="min-w-0 flex-1">
                  <span className="block font-titulo text-[1.05rem]">{f.titulo}</span>
                  <span className="block truncate text-cinza">{f.origem}</span>
                </span>
                <span className="shrink-0 text-ouro">{esta && tocando ? <IconePausar tamanho={18} /> : <IconeTocar tamanho={18} />}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
