"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { PedirAvisos } from "@/components/avisos/PedirAvisos";
import { BotaoLink, Botao } from "@/components/ui/Botao";
import { tirarCartaDoDia, type Tiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { baralhoReabreEm, mensagemDeIntervalo } from "@/lib/ritual/intervalo";
import type { LeituraDoDia } from "@/lib/ritual/leitura";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import type { DiaVigilia } from "@/lib/ritual/vigilia";
import { Carta } from "./Carta";
import { CartaArte } from "./CartaArte";
import { DuasFaces } from "./DuasFaces";
import { MesaDoRitual } from "./MesaDoRitual";
import { NotaDiario } from "./NotaDiario";
import { Poeira } from "./Poeira";
import { useDiaLocal } from "./useDiaLocal";
import { Vigilia } from "./Vigilia";

export type ResultadoRitual = { tiragem: Tiragem; leitura: LeituraDoDia };

/**
 * O ritual do dia: o baralho que se embaralha com um toque, a carta que vira e, em "Revelar significado", o outro lado
 * dela, com a leitura. Se a última tiragem é de hoje no fuso do aparelho, a carta já está na mesa. O sorteio é do banco.
 */
export function Ritual({ direto = false, ultima, vigilia, temMapa, lembreteAtivo }: { /** Chegou pelo toque na carta: a mesa já abre. */ direto?: boolean; ultima: ResultadoRitual | null; vigilia: { dias: DiaVigilia[]; inicio: number }; temMapa: boolean; lembreteAtivo: boolean }) {
  const local = useDiaLocal();
  const [resultado, setResultado] = useState<ResultadoRitual | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [cartaSelecionada, setCartaSelecionada] = useState(false);
  const [virou, setVirou] = useState(false);
  const [significado, setSignificado] = useState(false);
  const mesa = useRef<HTMLElement>(null);
  const [erro, setErro] = useState<string>();
  const [tentativa, setTentativa] = useState(0);
  const [anotando, setAnotando] = useState(false);
  const [pendente, iniciar] = useTransition();

  const deHoje = local && ultima && ultima.tiragem.dia === local.hoje ? ultima : null;
  const atual = resultado ?? deHoje;
  const [abertoEm] = useState(() => Date.now());
  // Tiragem de ontem há menos de 18 horas: o banco recusaria o corte, então o aviso vem antes do baralho.
  const reabre = local && !atual && ultima ? baralhoReabreEm(ultima.tiragem.criado_em, new Date(abertoEm)) : null;

  function cortar(entropia: string) {
    if (!local) return;
    setErro(undefined);
    iniciar(async () => {
      const chamada = await chamarServidor(() => tirarCartaDoDia(entropia, local.fuso));
      const r = chamada.ok ? chamada.valor : null;
      if (!r || !r.ok) {
        setErro(r ? r.erro : chamada.ok ? undefined : chamada.erro);
        setTentativa((n) => n + 1); // remonta o baralho para poder cortar de novo
        return;
      }
      setResultado({ tiragem: r.tiragem, leitura: r.leitura });
    });
  }

  // A nota pode ter mudado no caderno: a do servidor vale mais que a do momento em que a carta saiu.
  const nota = atual && ultima?.tiragem.id === atual.tiragem.id ? ultima.tiragem.nota : (atual?.tiragem.nota ?? null);
  const podeRevelar = atual !== null && (resultado === null || virou);
  const mostrandoCarta = atual !== null && (resultado === null || cartaSelecionada);

  /** A carta já virou na mesa cósmica: aqui ela aparece pronta, já do lado da leitura. */
  function abrirLeitura() {
    setCartaSelecionada(true);
    setRevelada(true);
    setVirou(true);
    setSignificado(true);
  }

  function trocarFace(para: boolean) {
    setSignificado(para);
    // O outro lado tem outro tamanho: a mesa volta ao começo da tela.
    if (mesa.current && mesa.current.getBoundingClientRect().top < 0) mesa.current.scrollIntoView({ block: "start" });
  }

  return (
    <div className="space-y-10">
      {!mostrandoCarta && (
        <header className="text-center">
          <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Ritual de hoje</h1>
          <p className="mt-1 font-leitura text-xl text-pergaminho/95">Uma carta, o céu do dia e uma prática.</p>
        </header>
      )}

      {!temMapa && !mostrandoCarta && (
        <p className="border-l-2 border-ouro/50 pl-4 font-leitura text-lg text-pergaminho/90">
          Sem o seu mapa, o céu do dia traz só a Lua. <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar o nascimento</Link>
        </p>
      )}

      <section ref={mesa} className="relative -mx-5 scroll-mt-20 overflow-x-clip px-5 py-4 md:mx-0 md:px-0">
        <Poeira />
        <div className="relative">
          {local === null ? (
            <p className="py-24 text-center font-leitura text-lg text-cinza italic">Preparando o baralho…</p>
          ) : reabre && !mostrandoCarta ? (
            <div className="py-16 text-center">
              <p role="status" className="font-leitura text-xl text-pergaminho">{mensagemDeIntervalo(reabre, new Date(abertoEm), local.fuso)}</p>
              <p className="mt-3 text-sm text-cinza">
                O baralho descansa 18 horas entre um ritual e outro. <Link href="/ritual/diario" className="text-ouro underline-offset-4 hover:underline">Reler a última carta no Diário</Link>
              </p>
            </div>
          ) : mostrandoCarta ? (
            <DuasFaces
              verso={significado}
              carta={
                <div className="flex flex-col items-center gap-5">
                  <h1 className="sr-only">{tituloDaCarta(atual.leitura.carta.titulo, atual.leitura.invertida)}</h1>
                  <Carta carta={atual.leitura.carta} invertida={atual.leitura.invertida} revelada={resultado === null ? true : revelada} onRevelada={() => setVirou(true)} />
                  <Botao type="button" onClick={() => trocarFace(true)} disabled={!podeRevelar} className={`relative transition-opacity duration-500 ${podeRevelar ? "" : "opacity-0!"}`}>Revelar significado</Botao>
                </div>
              }
              significado={
                <Significado leitura={atual.leitura}>
                  <div className="flex flex-wrap justify-center gap-3 pt-1">
                    <Botao type="button" variante="sutil" onClick={() => trocarFace(false)}>Ver a carta</Botao>
                    {!nota && (
                      <Botao type="button" variante="sutil" onClick={() => setAnotando((v) => !v)} aria-expanded={anotando}>Anotar</Botao>
                    )}
                    <BotaoLink href="/oraculo/perguntar?de=ritual" variante="sutil">Pedir ao Oráculo</BotaoLink>
                  </div>
                  {(anotando || nota) && <NotaDiario id={atual.tiragem.id} notaInicial={nota} />}
                </Significado>
              }
            />
          ) : (
            <div>
              <MesaDoRitual
                direto={direto}
                onCortar={cortar}
                sorteada={resultado?.leitura ?? null}
                pendente={pendente}
                erro={erro}
                falhas={tentativa}
                onSelecionada={() => { setCartaSelecionada(true); requestAnimationFrame(() => setRevelada(true)); }}
                onLer={abrirLeitura}
              />
              {erro && (
                <p role="alert" className="mt-4 text-center text-brasa">
                  {erro}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {atual && podeRevelar && (
        lembreteAtivo ? (
          <p className="text-sm text-cinza">
            Lembrete do ritual ligado. <Link href="/perfil" className="text-ouro underline-offset-4 hover:underline">Ajustar</Link>
          </p>
        ) : (
          <PedirAvisos />
        )
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Vigília</h2>
          <nav aria-label="Ritual" className="flex gap-5 text-sm">
            <Link href="/ritual/diario" className="text-cinza hover:text-pergaminho">Diário</Link>
            <Link href="/ritual/codice" className="text-cinza hover:text-pergaminho">Códice</Link>
          </nav>
        </div>
        <Vigilia dias={vigilia.dias} inicio={vigilia.inicio} />
        <p className="mt-3 text-sm text-cinza">Cada dia com ritual acende a fase da Lua. Sem contagem e sem cobrança: dia sem ritual é só um dia.</p>
      </section>
    </div>
  );
}

/** O outro lado da carta: o nome, o que ela diz, o céu e a prática. A miniatura guarda a posição em que a carta saiu. */
function Significado({ leitura, children }: { leitura: LeituraDoDia; children: ReactNode }) {
  const { carta, invertida, frases } = leitura;
  return (
    <article className="significado">
      <div aria-hidden className="significado-carta"><CartaArte carta={carta} className={invertida ? "rotate-180" : ""} /></div>
      <h1 className="text-center font-titulo text-[clamp(1.8rem,8vw,2.4rem)] leading-tight text-ouro">{carta.titulo}{invertida && <span className="sr-only">, invertida</span>}</h1>
      <p className="text-center font-leitura text-[1.45rem] leading-snug text-balance text-pergaminho">{carta.resumo}</p>
      <p className="font-leitura text-xl leading-relaxed text-pergaminho/95">{invertida ? carta.sombra : carta.luz}</p>
      <div>
        <h2 className="font-titulo text-[1.05rem] text-ouro">O céu de hoje</h2>
        <p className="mt-1 font-leitura text-lg leading-relaxed text-pergaminho/95">{frases.lua}</p>
        {frases.transito && <p className="mt-1 font-leitura text-lg leading-relaxed text-pergaminho/95">{frases.transito}</p>}
      </div>
      <div>
        <h2 className="font-titulo text-[1.05rem] text-ouro">Prática de hoje</h2>
        <p className="mt-1 font-leitura text-lg leading-relaxed text-pergaminho/95">{carta.pratica}</p>
      </div>
      {children}
    </article>
  );
}
