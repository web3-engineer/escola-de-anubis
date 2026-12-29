"use client";

import { useEffect, useState } from "react";
import { andamento, quantoFalta } from "@/lib/voz/espera";

/** A voz já gravada chega num instante: só depois disto vale a pena mostrar a barra. */
const DISCRETA = 450;

/** Barra acima da pílula enquanto a voz de um trecho fica pronta. O tempo é uma previsão, pelo tamanho do trecho. */
export function PreparoDaVoz({ desde, previsto }: { desde: number; previsto: number }) {
  const [inicio] = useState(() => Date.now());
  const [agora, setAgora] = useState(inicio);
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 200);
    return () => clearInterval(t);
  }, []);
  if (agora - inicio < DISCRETA) return null;
  const parte = andamento(agora - desde, previsto);
  const falta = quantoFalta(agora - desde, previsto);
  return (
    <div className="preparo-voz">
      <p className="flex items-baseline justify-between gap-3 text-sm">
        <span role="status" className="font-titulo text-ouro">Preparando a voz</span>
        <span className="text-cinza tabular-nums">{falta}</span>
      </p>
      <div role="progressbar" aria-label="Preparando a voz" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(parte * 100)} aria-valuetext={falta} className="preparo-voz-trilho">
        <span style={{ transform: `scaleX(${parte})` }} />
      </div>
      {previsto >= 12_000 && <p className="text-[0.8rem] leading-snug text-cinza">Só na primeira vez. Depois, este trecho toca na hora.</p>}
    </div>
  );
}
