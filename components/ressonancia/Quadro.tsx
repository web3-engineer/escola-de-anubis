"use client";

import { useEffect, useRef, useState } from "react";
import { ESPECTRO, type Quadro as Desenho } from "@/lib/ressonancia/tipos";

/** As cores de sempre dos espectrogramas: do azul-noite, onde há silêncio, ao branco, onde a Terra soa mais forte. */
const CORES = [[0, 6, 10, 48], [0.2, 14, 44, 150], [0.4, 20, 140, 170], [0.55, 60, 190, 90], [0.7, 245, 220, 60], [0.85, 235, 90, 40], [1, 255, 255, 255]] as const;
const PALETA = Array.from({ length: 256 }, (_, n) => {
  if (!n) return [5, 7, 22, 255];
  const v = (n - 1) / 254;
  const k = Math.max(1, CORES.findIndex((c) => c[0] >= v));
  const [a, b] = [CORES[k - 1]!, CORES[k]!];
  const p = (v - a[0]) / (b[0] - a[0]);
  return [a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[3] + (b[3] - a[3]) * p, 255];
});
const FUSO = "America/Sao_Paulo";
const dia = (iso: string, ano = false) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", year: ano ? "numeric" : undefined, timeZone: FUSO }).format(new Date(iso));
const horaDe = (t: number) => Number(new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", hourCycle: "h23", timeZone: FUSO }).format(t));
const altura = (hz: number) => ((hz - ESPECTRO.de) / (ESPECTRO.ate - ESPECTRO.de)) * 100;
/** Onde cada voz costuma aparecer neste sensor: um pouco abaixo dos valores de livro nas mais agudas. */
const VOZES = [7.8, 14.2, 20.2, 26.3, 32.8];

/** O dia inteiro do sensor numa imagem só, como a dos observatórios. */
export function Quadro() {
  const tela = useRef<HTMLCanvasElement>(null);
  const [q, setQ] = useState<Desenho | null>(null);
  const [falta, setFalta] = useState(false);
  useEffect(() => {
    let vivo = true;
    const buscar = async () => {
      const r = await fetch("/api/ressonancia/quadro").then((x) => (x.ok ? (x.json() as Promise<Desenho>) : null)).catch(() => null);
      if (!vivo) return;
      if (r) setQ(r);
      setFalta(!r);
    };
    void buscar();
    const t = setInterval(() => !document.hidden && void buscar(), 10 * 60_000);
    return () => {
      vivo = false;
      clearInterval(t);
    };
  }, []);
  useEffect(() => {
    const c = tela.current;
    if (!c || !q) return;
    c.width = q.colunas;
    c.height = q.linhas;
    const ctx = c.getContext("2d")!;
    const img = ctx.createImageData(q.colunas, q.linhas);
    const p = atob(q.pontos);
    for (let x = 0; x < q.colunas; x++) for (let l = 0; l < q.linhas; l++) img.data.set(PALETA[p.charCodeAt(x * q.linhas + l)]!, ((q.linhas - 1 - l) * q.colunas + x) * 4);
    ctx.putImageData(img, 0, 0);
  }, [q]);

  // As horas redondas de Brasília, de seis em seis.
  const de = q ? +new Date(q.de) : 0;
  const horas = q ? Array.from({ length: 24 }, (_, i) => ({ em: (i / 24) * 100, h: horaDe(de + i * 3600_000) })).filter((x) => x.h % 6 === 0) : [];
  const passado = q && Math.abs(+new Date(q.medidoDe) - de) > 3 * 3600_000;

  return (
    <figure className="rounded-2xl border border-bronze/35 bg-[#0b0d18] p-3 text-[#e9dfc9] sm:p-5">
      <div className="flex gap-2">
        <div aria-hidden className="relative w-11 shrink-0 text-right font-sans text-[0.8rem] tabular-nums">
          {VOZES.map((hz) => <span key={hz} className="absolute right-0 translate-y-1/2" style={{ bottom: `${altura(hz)}%` }}>{Math.round(hz)} Hz</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          <canvas ref={tela} role="img" aria-label="Desenho das frequências medidas em 24 horas. Cinco faixas claras atravessam a imagem de lado a lado: são as cinco ressonâncias da Terra." className="block h-64 w-full rounded-md bg-[#050716] sm:h-80" />
          {!q && <p role="status" className="absolute inset-0 grid place-items-center px-6 text-center text-[#cfc4ad]">{falta ? "O desenho deste dia ainda está sendo feito. Ele aparece aqui sozinho." : "Abrindo o desenho do dia."}</p>}
        </div>
      </div>
      <div aria-hidden className="relative mt-1.5 ml-13 h-5 font-sans text-[0.8rem] tabular-nums">
        {horas.map((x) => <span key={x.h} className={x.em > 3 ? "absolute -translate-x-1/2" : "absolute"} style={{ left: `${x.em}%` }}>{x.h}h</span>)}
      </div>
      <div aria-hidden className="mt-3 ml-13 flex items-center gap-3 text-[0.85rem] text-[#cfc4ad]">
        <span>Fraco</span>
        <span className="h-2 flex-1 rounded-full" style={{ background: `linear-gradient(90deg, ${CORES.map(([p, r, g, b]) => `rgb(${r} ${g} ${b}) ${p * 100}%`).join(", ")})` }} />
        <span>Forte</span>
      </div>
      {q && (
        <figcaption className="mt-3 text-[#cfc4ad]">
          Medição do sensor da Califórnia, de {dia(q.medidoDe)} a {dia(q.medidoAte, true)}, na hora de Brasília.
          {passado ? " O sensor está em silêncio agora: estas são as medidas guardadas da mesma época do ano." : ""}
        </figcaption>
      )}
    </figure>
  );
}
