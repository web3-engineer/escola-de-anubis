"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { useGiro } from "@/components/templo/useGiro";
import { aspectosFortes } from "@/lib/astro/aspectos";
import { GLIFO_SIGNO, NOME_SIGNO } from "@/lib/astro/nomes";
import { pontosDaRoda, type PontoDaRoda } from "@/lib/astro/roda";
import { SIGNOS, type Mapa, type Signo } from "@/lib/astro/tipos";

const RAIO = [141, 113, 86] as const;
const COR: Record<PontoDaRoda["id"], string> = { sol: "#ffce68", lua: "#e2e8ff", mercurio: "#96e8d6", venus: "#ffb0d6", marte: "#ff8468", jupiter: "#c7a4ff", saturno: "#dcc48e", urano: "#8fdcff", netuno: "#7fa8ff", plutao: "#e08a9c", nodo: "#ffe9b8" };
/** Fogo, terra, ar e água, na ordem do zodíaco. */
const ELEMENTO = ["#a8482a", "#5c7a34", "#7a62b8", "#2c62a4"];
const rad = (g: number) => (g * Math.PI) / 180;
const f = (n: number) => +n.toFixed(2);

/**
 * O mapa como um instrumento de latão: o anel dos signos em esmalte, os astros acesos no grau em que estavam e os fios
 * dos encontros. O Ascendente fica à esquerda e o zodíaco corre no sentido anti-horário, como num mapa tradicional; sem a
 * hora, Áries fica à esquerda e não há casas. O dedo gira o disco, e ele volta sozinho ao seu lugar.
 */
export function Roda({ mapa, escolhido, aoEscolher }: { mapa: Mapa; escolhido: string; aoEscolher: (id: string) => void }) {
  const disco = useRef<HTMLDivElement>(null);
  const calmo = useMenosMovimento();
  const giro = useRef(0);
  const pedido = useRef(0);
  const ref = mapa.asc ?? 0;
  const ponto = (lon: number, r: number) => {
    const a = rad(180 + lon - ref);
    return { x: f(r * Math.cos(a)), y: f(-r * Math.sin(a)) };
  };
  const linha = (lon: number, r1: number, r2: number) => {
    const [a, b] = [ponto(lon, r1), ponto(lon, r2)];
    return { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  };
  const fatia = (i: number) => {
    const [a, b, c, d] = [ponto(i * 30, 194), ponto(i * 30 + 30, 194), ponto(i * 30 + 30, 162), ponto(i * 30, 162)];
    return `M${a.x} ${a.y}A194 194 0 0 0 ${b.x} ${b.y}L${c.x} ${c.y}A162 162 0 0 1 ${d.x} ${d.y}Z`;
  };

  const por = (g: number) => { giro.current = g; disco.current?.style.setProperty("--giro", `${g.toFixed(2)}deg`); };
  useGiro(disco, {
    aoPegar: () => cancelAnimationFrame(pedido.current),
    aoGirar: (g) => por(giro.current + g),
    aoSoltar: (v0) => {
      if (calmo) return por(0);
      // Uma mola: embala com a mão, passa do ponto e assenta. Voltas inteiras não precisam ser desfeitas.
      let g = ((giro.current + 180) % 360 + 360) % 360 - 180, v = Math.max(-700, Math.min(700, v0)), antes = 0;
      const andar = (t: number) => {
        const dt = antes ? Math.min(0.03, (t - antes) / 1000) : 0.016;
        antes = t;
        v += (-g * 26 - v * 5) * dt;
        g += v * dt;
        if (Math.abs(g) < 0.05 && Math.abs(v) < 0.5) return por(0);
        por(g);
        pedido.current = requestAnimationFrame(andar);
      };
      pedido.current = requestAnimationFrame(andar);
    },
  });
  useEffect(() => () => cancelAnimationFrame(pedido.current), []);

  const pontos = pontosDaRoda(mapa);
  const fios = aspectosFortes(mapa, 12);

  return (
    <div ref={disco} className="roda-selo" style={{ "--giro": "0deg" } as CSSProperties}>
      <svg viewBox="-200 -200 400 400" role="group" aria-label={`Roda do mapa: o Sol, a Lua, os planetas e o Nodo Norte nos signos${mapa.cuspides ? " e nas casas" : ""}.`} className="roda-selo-disco">
        <defs>
          <radialGradient id="rs-ceu"><stop offset="0" stopColor="#3a2475" /><stop offset=".5" stopColor="#170e38" /><stop offset="1" stopColor="#080414" /></radialGradient>
          <linearGradient id="rs-ouro" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff0c0" /><stop offset=".35" stopColor="#c48e3c" /><stop offset=".6" stopColor="#ffe6ac" /><stop offset="1" stopColor="#8d5c1f" /></linearGradient>
          <radialGradient id="rs-luz"><stop offset="0" stopColor="#fff6d6" /><stop offset=".22" stopColor="#ffd680" stopOpacity=".85" /><stop offset="1" stopColor="#ffaa46" stopOpacity="0" /></radialGradient>
        </defs>
        <circle r="198" fill="url(#rs-ceu)" />
        {Array.from({ length: 70 }, (_, i) => {
          const a = i * 2.39996, r = 18 + Math.sqrt(i / 70) * 138;
          return <circle key={i} cx={f(Math.cos(a) * r)} cy={f(Math.sin(a) * r)} r={i % 9 ? 0.6 : 1.2} fill="#fff" opacity={0.25 + ((i * 7) % 5) * 0.12} />;
        })}
        {SIGNOS.map((s, i) => {
          const g = ponto(i * 30 + 15, 178);
          return (
            <g key={s}>
              <path d={fatia(i)} fill={ELEMENTO[i % 4]} fillOpacity=".5" stroke="url(#rs-ouro)" strokeWidth="1.3" />
              <text x={g.x} y={g.y} textAnchor="middle" dominantBaseline="central" fontSize="19" fill="#ffe9b8"><title>{NOME_SIGNO[s as Signo]}</title>{GLIFO_SIGNO[s]}</text>
            </g>
          );
        })}
        <g fill="none" stroke="url(#rs-ouro)"><circle r="196" strokeWidth="4" /><circle r="162" strokeWidth="2.4" /><circle r="72" strokeWidth="1.2" opacity=".8" /></g>
        <path d={Array.from({ length: 72 }, (_, i) => { const l = linha(i * 5, 162, i % 6 ? 158.5 : 155); return `M${l.x1} ${l.y1}L${l.x2} ${l.y2}`; }).join("")} stroke="#f0cf88" strokeOpacity=".6" strokeWidth=".8" />

        {mapa.cuspides?.map((cusp, i) => {
          const prox = mapa.cuspides![(i + 1) % 12]!, n = ponto(cusp + ((prox - cusp + 360) % 360) / 2, 64);
          const forte = i % 3 === 0;
          return (
            <g key={i}>
              <line {...linha(cusp, 72, 155)} stroke={forte ? "#ffce7a" : "#f0cf88"} strokeOpacity={forte ? 0.75 : 0.2} strokeWidth={forte ? 1.3 : 0.9} />
              <text x={n.x} y={n.y} textAnchor="middle" dominantBaseline="central" fontSize="9.5" fill="#cbb78c">{i + 1}</text>
            </g>
          );
        })}

        {fios.map((a) => {
          const [de, ate] = [ponto(mapa.corpos[a.corpoA].lon, 56), ponto(mapa.corpos[a.corpoB].lon, 56)];
          const seu = escolhido === a.corpoA || escolhido === a.corpoB || escolhido === "aspectos";
          return <line key={`${a.corpoA}${a.corpoB}`} x1={de.x} y1={de.y} x2={ate.x} y2={ate.y} stroke={a.aspecto === "quadratura" || a.aspecto === "oposição" ? "#ff9478" : "#9fd0ff"} strokeWidth={seu ? 2 : 1} strokeOpacity={seu ? 0.95 : 0.3} strokeLinecap="round" />;
        })}
        <circle r="17" fill="url(#rs-luz)" className="roda-selo-centro" />

        {pontos.map((p) => {
          const g = ponto(p.lon, RAIO[p.nivel]!), vez = escolhido === p.id, r = p.id === "sol" || p.id === "lua" ? 13 : 11.5;
          return (
            <g key={p.id}>
              <line {...linha(p.lon, RAIO[p.nivel]! + r, 162)} stroke={COR[p.id]} strokeOpacity={vez ? 0.95 : 0.4} strokeWidth={vez ? 1.8 : 1} />
              {/* O glifo fica em pé mesmo com o disco girado. */}
              <g transform={`translate(${g.x} ${g.y})`}>
                <g className="roda-selo-astro" role="button" tabIndex={0} aria-label={`${p.nome}: ler`} aria-pressed={vez} style={{ "--cor": COR[p.id] } as CSSProperties} onClick={() => aoEscolher(p.id)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); aoEscolher(p.id); } }}>
                  <circle r="21" fill="transparent" />
                  <circle r={r + 9} className="roda-selo-aura" fill={COR[p.id]} />
                  <circle r={r} fill={vez ? COR[p.id] : "#0c0620"} stroke={COR[p.id]} strokeWidth="1.8" />
                  <text textAnchor="middle" dominantBaseline="central" y=".5" fontSize={r * 1.42} fill={vez ? "#0c0620" : COR[p.id]}>{p.glifo}</text>
                </g>
              </g>
            </g>
          );
        })}
      </svg>
      {mapa.asc !== null && <button type="button" onClick={() => aoEscolher("asc")} aria-pressed={escolhido === "asc"} aria-label="Ascendente: ler" className="roda-selo-asc">Asc</button>}
    </div>
  );
}
