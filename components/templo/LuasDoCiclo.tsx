"use client";

import { useRef, type CSSProperties } from "react";
import type { FaseLua } from "@/lib/astro/luaDoDia";
import type { NoiteDeLua } from "@/lib/templo/ciclo";
import { Estande } from "./Estande";
import { LuaPequena } from "./LuaPequena";
import { LuaViva } from "./LuaViva";
import { useRoleta } from "./useRoleta";

type Textos = Record<FaseLua, { pede: string; praticas: string[]; palavras: string }>;

/** A Lua de agora no meio e as trinta noites do ciclo em volta: a noite que fica no alto é a que a Lua grande mostra. */
export function LuasDoCiclo({ ciclo, textos }: { ciclo: NoiteDeLua[]; textos: Textos }) {
  const roda = useRef<HTMLDivElement>(null);
  const { n, ir } = useRoleta(roda, ciclo.length, 0);
  const noite = ciclo[n]!;
  const texto = textos[noite.fase];
  const quando = n === 0 ? "Hoje" : n === 1 ? "Amanhã" : noite.semana;

  return (
    <div className="objeto-texto tela-larga space-y-10">
      <div className="space-y-10">
      <Estande
        titulo="Fases da Lua"
        placa={
          <>
            <p className="first-letter:uppercase">{quando}, {noite.data}</p>
            <p className="estande-nome">{noite.nome}</p>
            <p>{noite.luz}% iluminada, em {noite.signo}</p>
          </>
        }
      >
        <div
          ref={roda}
          role="slider"
          tabIndex={0}
          aria-label="Noites do ciclo"
          aria-valuemin={0}
          aria-valuemax={ciclo.length - 1}
          aria-valuenow={n}
          aria-valuetext={`${noite.data}: ${noite.nome}, ${noite.luz}% iluminada`}
          onKeyDown={(e) => {
            const passo = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
            if (!passo) return;
            e.preventDefault();
            ir(n + passo);
          }}
          className="roleta luas"
          style={{ "--giro": "0deg", "--luz": noite.luz / 100 } as CSSProperties}
        >
          <span aria-hidden className="luas-halo" />
          <LuaViva angulo={noite.angulo} className="luas-grande" />
          {ciclo.map((l, i) => (
            <span key={l.iso} aria-hidden className="roda-raio" style={{ "--lugar": `${(i * 360) / ciclo.length}deg` } as CSSProperties}>
              <button type="button" tabIndex={-1} onClick={() => ir(i)} data-vez={i === n || undefined} data-virada={l.exata ? "" : undefined} className="luas-noite"><LuaPequena angulo={l.angulo} className="h-full w-full" /></button>
            </span>
          ))}
        </div>
      </Estande>

      <p className="-mt-4 text-center text-[1rem] text-cinza">
        {n === 0 ? "Gire a roda para ver as próximas noites." : <button type="button" onClick={() => ir(0)} className="px-3 py-1 text-ouro underline-offset-4 hover:underline">Voltar para hoje</button>}
      </p>

      </div>
      <div className="space-y-10">
      <section aria-labelledby="pede" className="vidro p-6">
        <h2 id="pede" className="font-titulo text-[1.25rem] text-ouro">O que a {noite.nome} pede</h2>
        <p className="mt-1 font-leitura text-lg text-cinza first-letter:uppercase">{texto.palavras}</p>
        <p className="mt-3 font-leitura text-[1.25rem] leading-relaxed text-pergaminho/95">{texto.pede}</p>
        <ul className="mt-5 space-y-2.5 font-leitura text-[1.2rem] leading-snug text-pergaminho/95">
          {texto.praticas.map((p) => (
            <li key={p} className="flex gap-3"><span aria-hidden className="text-ouro">☥</span><span>{p}</span></li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="viradas">
        <h2 id="viradas" className="font-titulo text-[1.25rem] text-ouro">Quando a Lua muda</h2>
        <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-2">
          {ciclo.map((l, i) => l.exata && (
            <li key={l.iso}>
              <button type="button" onClick={() => { ir(i); roda.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }} className="vidro flex h-full w-full flex-col items-center gap-2 px-3 py-5 text-center">
                <LuaPequena angulo={l.angulo} className="h-16 w-16" />
                <span className="font-titulo text-[1rem] leading-tight text-ouro">{l.nome}</span>
                <span className="font-leitura text-[1.08rem] leading-tight text-pergaminho/95">{l.data}, às {l.exata}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
      </div>
    </div>
  );
}
