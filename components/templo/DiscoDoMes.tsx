"use client";

import Link from "next/link";
import { useRef, type CSSProperties } from "react";
import type { MesEsoterico } from "@/lib/templo/mes";
import { Estande } from "./Estande";
import { LuaPequena } from "./LuaPequena";
import { useRoleta } from "./useRoleta";

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
const SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const texto = (simbolo: string) => `${simbolo}︎`;

/** O calendário como um disco de ouro: os dias do mês gravados na borda, com a Lua de cada um. O dia no alto é o que se lê. */
export function DiscoDoMes({ mes, hoje, anterior, seguinte }: { mes: MesEsoterico; /** O dia de hoje, quando é este mês. */ hoje: number | null; anterior: string | null; seguinte: string | null }) {
  const roda = useRef<HTMLDivElement>(null);
  const total = mes.dias.length;
  const inicial = (hoje ?? 1) - 1;
  const { n, ir } = useRoleta(roda, total, inicial);
  const d = mes.dias[n]!;
  const { regente, lua } = d;
  const vizinho = (m: string) => MESES[Number(m.slice(5)) - 1];

  return (
    <div className="objeto-texto tela-larga space-y-10">
      <div className="space-y-10">
      <Estande
        titulo="Calendário Esotérico"
        placa={
          <>
            <p className="first-letter:uppercase">{d.dia === hoje ? "Hoje, " : ""}{lua.semana}</p>
            <p className="estande-nome">{lua.data}</p>
            <p>{regente.nome} rege, {regente.arcanjo} guarda</p>
          </>
        }
      >
        <div
          ref={roda}
          role="slider"
          tabIndex={0}
          aria-label="Dias do mês"
          aria-valuemin={1}
          aria-valuemax={total}
          aria-valuenow={d.dia}
          aria-valuetext={`${lua.semana}, ${lua.data}`}
          onKeyDown={(e) => {
            const passo = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
            if (!passo) return;
            e.preventDefault();
            ir(n + passo);
          }}
          className="roleta disco"
          style={{ "--giro": `${(-inicial * 360) / total}deg` } as CSSProperties}
        >
          <div aria-hidden className="disco-placa">
            <svg viewBox="-200 -200 400 400" className="absolute inset-0 h-full w-full">
              {mes.dias.map((x, i) => {
                const meio = (360 / total) * (i + 0.5);
                return <path key={x.dia} d="M0-196V-108" transform={`rotate(${meio})`} stroke="#5d3a10" strokeOpacity=".55" strokeWidth="1.2" />;
              })}
              <circle r="146" fill="none" stroke="#5d3a10" strokeOpacity=".7" strokeWidth="1.4" />
              <circle r="196" fill="none" stroke="#fff2c8" strokeOpacity=".7" strokeWidth="1.5" />
            </svg>
            {mes.dias.map((x, i) => (
              <span key={x.dia} className="disco-casa" style={{ transform: `rotate(${(i * 360) / total}deg)` }}>
                <button type="button" tabIndex={-1} onClick={() => ir(i)} data-vez={i === n || undefined} data-hoje={x.dia === hoje || undefined} className="disco-dia">
                  <span className="disco-numero">{x.dia}</span>
                  <LuaPequena angulo={x.lua.angulo} className="disco-lua" />
                </button>
              </span>
            ))}
          </div>
          <div aria-hidden className="disco-centro">
            <span key={regente.planeta} className="disco-astro">{texto(regente.simbolo)}</span>
            <span className="font-titulo text-[1.05rem] leading-none">{MESES[mes.mes - 1]}</span>
            <span className="mt-1 text-[.95rem] leading-none text-[#d9c39a]">{mes.ano}</span>
          </div>
          <span aria-hidden className="roleta-ponteiro" />
        </div>
      </Estande>

      <nav aria-label="Trocar de mês" className="-mt-4 flex items-center justify-between gap-3 font-titulo text-[1rem]">
        {anterior ? <Link href={`?mes=${anterior}`} scroll={false} className="flex min-h-11 items-center gap-2 text-ouro first-letter:uppercase hover:underline"><Ponta />{vizinho(anterior)}</Link> : <span />}
        {hoje !== null && d.dia !== hoje && <button type="button" onClick={() => ir(hoje - 1)} className="min-h-11 px-2 text-pergaminho hover:text-ouro">Hoje</button>}
        {hoje === null && <Link href="/templo/calendario" scroll={false} className="flex min-h-11 items-center px-2 text-pergaminho hover:text-ouro">Hoje</Link>}
        {seguinte ? <Link href={`?mes=${seguinte}`} scroll={false} className="flex min-h-11 items-center gap-2 text-ouro hover:underline">{vizinho(seguinte)}<Ponta depois /></Link> : <span />}
      </nav>

      </div>
      <div className="space-y-10">
      <section aria-labelledby="dia" className="vidro space-y-6 p-6">
        <h2 id="dia" className="font-titulo text-[1.4rem] leading-tight text-ouro">{lua.data}</h2>
        {d.marcos.map((m) => (
          <div key={m.nome} className="border-l-2 border-ouro pl-4">
            <p className="font-titulo text-[1.1rem] text-ouro">{m.nome}</p>
            <p className="mt-0.5 font-leitura text-[1.15rem] leading-snug text-pergaminho/95">{m.texto}</p>
          </div>
        ))}
        <dl className="grid gap-5 sm:grid-cols-2">
          <Linha marca={<span className="font-leitura text-[2.1rem] leading-none text-ouro">{texto(regente.simbolo)}</span>} nome={`${regente.nome} rege o dia`} de={regente.palavras} />
          <Linha marca={<Asa />} nome={`Arcanjo ${regente.arcanjo}`} de="guarda este dia da semana" />
          <Linha marca={<LuaPequena angulo={lua.angulo} className="h-10 w-10" />} nome={lua.nome} de={`${lua.exata ? `começa às ${lua.exata}, ` : ""}em ${lua.signo}, ${lua.luz}% iluminada`} />
          <Linha marca={<span className="font-leitura text-[2.1rem] leading-none text-ouro">{texto("☉")}</span>} nome={`Sol em ${d.sol}`} de="o signo que ilumina o mundo" />
        </dl>
        <div>
          <p className="font-titulo text-[1.1rem] text-ouro">{d.titulo}</p>
          <p className="mt-0.5 font-leitura text-[1.2rem] leading-snug text-pergaminho/95">{d.frase}</p>
        </div>
      </section>

      <section aria-labelledby="mes">
        <h2 id="mes" className="text-center font-titulo text-[1.25rem] text-ouro first-letter:uppercase">{MESES[mes.mes - 1]} de {mes.ano}</h2>
        <div aria-hidden className="mt-4 grid grid-cols-7 text-center text-[.95rem] text-cinza">{SEMANA.map((s) => <span key={s}>{s}</span>)}</div>
        <ol className="mes-grade">
          {mes.dias.map((x, i) => (
            <li key={x.dia} style={i === 0 ? { gridColumnStart: x.semana + 1 } : undefined}>
              <button
                type="button"
                onClick={() => { ir(i); roda.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }}
                aria-label={`${x.lua.data}, ${x.lua.nome}${x.marcos.map((m) => `, ${m.nome}`).join("")}`}
                aria-current={x.dia === hoje ? "date" : undefined}
                aria-pressed={i === n}
              >
                <span>{x.dia}</span>
                <LuaPequena angulo={x.lua.angulo} className="h-6 w-6" />
                {x.marcos.length > 0 && <i aria-hidden className="mes-marco" />}
              </button>
            </li>
          ))}
        </ol>
        {mes.dias.some((x) => x.marcos.length) && (
          <ul className="mt-5 space-y-2">
            {mes.dias.flatMap((x, i) => x.marcos.map((m) => (
              <li key={`${x.dia}${m.nome}`}>
                <button type="button" onClick={() => { ir(i); roda.current?.scrollIntoView({ block: "center", behavior: "smooth" }); }} className="flex w-full items-baseline gap-3 py-1 text-left font-leitura text-[1.15rem] text-pergaminho/95 hover:text-ouro">
                  <span className="w-7 shrink-0 text-right font-titulo text-[1.05rem] text-ouro">{x.dia}</span>{m.nome}
                </button>
              </li>
            )))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}

const Linha = ({ marca, nome, de }: { marca: React.ReactNode; nome: string; de: string }) => (
  <div className="flex items-center gap-4">
    <span aria-hidden className="grid h-11 w-11 shrink-0 place-items-center">{marca}</span>
    <div>
      <dt className="font-titulo text-[1.05rem] leading-tight text-pergaminho">{nome}</dt>
      <dd className="mt-0.5 font-leitura text-[1.1rem] leading-tight text-pergaminho/85">{de}</dd>
    </div>
  </div>
);

const Ponta = ({ depois = false }: { depois?: boolean }) => <svg aria-hidden viewBox="0 0 12 20" className={`h-4 w-2.5 ${depois ? "" : "rotate-180"}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m2 2 8 8-8 8" /></svg>;

const Asa = () => (
  <svg viewBox="0 0 48 40" className="h-9 w-10 text-ouro" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="24" cy="8" r="4.5" /><path d="M24 15v18M24 17C16 9 7 8 2 11c2 9 9 14 20 13M24 17c8-8 17-9 22-6-2 9-9 14-20 13M8 19c3 6 8 9 14 9M40 19c-3 6-8 9-14 9" />
  </svg>
);
