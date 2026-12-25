"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { PedirAvisos } from "@/components/avisos/PedirAvisos";
import { BotaoLink, Botao } from "@/components/ui/Botao";
import { Painel } from "@/components/ui/Painel";
import { tirarCartaDoDia, type Tiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { baralhoReabreEm, mensagemDeIntervalo } from "@/lib/ritual/intervalo";
import type { LeituraDoDia } from "@/lib/ritual/leitura";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import type { DiaVigilia } from "@/lib/ritual/vigilia";
import { Carta } from "./Carta";
import { MesaDoRitual } from "./MesaDoRitual";
import { NotaDiario } from "./NotaDiario";
import { Poeira } from "./Poeira";
import { useDiaLocal } from "./useDiaLocal";
import { Vigilia } from "./Vigilia";

export type ResultadoRitual = { tiragem: Tiragem; leitura: LeituraDoDia };

/**
 * O ritual do dia: antessala (baralho), revelação (a carta vira) e leitura. Se a última tiragem é de hoje no fuso do
 * aparelho, mostra a carta e a leitura direto, sem gesto. O sorteio é do banco (tirarCartaDoDia).
 */
export function Ritual({ direto = false, ultima, vigilia, temMapa, lembreteAtivo }: { /** Chegou pelo toque na carta: a mesa já abre. */ direto?: boolean; ultima: ResultadoRitual | null; vigilia: { dias: DiaVigilia[]; inicio: number }; temMapa: boolean; lembreteAtivo: boolean }) {
  const local = useDiaLocal();
  const [resultado, setResultado] = useState<ResultadoRitual | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [cartaSelecionada, setCartaSelecionada] = useState(false);
  const [leituraPronta, setLeituraPronta] = useState(false);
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

  const mostrarLeitura = atual !== null && (resultado === null || leituraPronta);
  const mostrandoCarta = atual !== null && (resultado === null || cartaSelecionada);

  /** A carta já virou na mesa cósmica: aqui ela aparece pronta, com a leitura. */
  function abrirLeitura() {
    setCartaSelecionada(true);
    setRevelada(true);
    setLeituraPronta(true);
  }

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Ritual de hoje</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Uma carta, o céu do dia e uma prática. Cerca de um minuto.</p>
      </header>

      {!temMapa && (
        <p className="border-l-2 border-ouro/50 pl-4 font-leitura text-lg text-pergaminho/90">
          Sem o seu mapa, o céu do dia traz só a Lua. <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar o nascimento</Link>
        </p>
      )}

      <section className="relative overflow-hidden py-6">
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
            <Carta carta={atual.leitura.carta} invertida={atual.leitura.invertida} revelada={resultado === null ? true : revelada} entrada={false} onRevelada={() => setLeituraPronta(true)} />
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
              {pendente && <p role="status" className="mt-4 text-center font-leitura text-lg text-cinza italic">O baralho se abre…</p>}
              {erro && (
                <p role="alert" className="mt-4 text-center text-brasa">
                  {erro}
                </p>
              )}
            </div>
          )}
        </div>
      </section>

      {mostrarLeitura && atual && (
        <Painel as="article" className="space-y-5">
          <p className="font-titulo text-[0.78rem] tracking-[0.22em] text-brasa">{atual.leitura.invertida ? "INVERTIDA" : "EM PÉ"} · RITUAL DE HOJE</p>
          <h2 className="font-titulo text-[1.5rem] text-ouro">{tituloDaCarta(atual.leitura.carta.titulo, atual.leitura.invertida)}</h2>
          <p className="font-leitura text-xl text-pergaminho italic">{atual.leitura.carta.resumo}</p>
          <p className="font-leitura text-lg text-pergaminho/95">{atual.leitura.invertida ? atual.leitura.carta.sombra : atual.leitura.carta.luz}</p>

          <div className="border-l-2 border-bronze/50 pl-4">
            <p className="font-titulo text-[0.78rem] tracking-[0.18em] text-bronze">O CÉU DE HOJE</p>
            <p className="mt-1 font-leitura text-lg text-pergaminho/95">{atual.leitura.frases.lua}</p>
            {atual.leitura.frases.transito && <p className="mt-1 font-leitura text-lg text-pergaminho/95">{atual.leitura.frases.transito}</p>}
          </div>

          <p className="border-l-2 border-ouro/60 pl-4 font-leitura text-lg text-pergaminho/95">
            <span className="font-titulo text-sm tracking-[0.15em] text-ouro">PRÁTICA DE HOJE · </span>
            {atual.leitura.carta.pratica}
          </p>

          <div className="flex flex-wrap gap-3 pt-1">
            <Botao type="button" variante="sutil" onClick={() => setAnotando((v) => !v)} aria-expanded={anotando}>
              Anotar
            </Botao>
            <BotaoLink href="/oraculo/perguntar?de=ritual" variante="sutil">
              Pedir ao Oráculo
            </BotaoLink>
          </div>
          {anotando && <NotaDiario id={atual.tiragem.id} notaInicial={atual.tiragem.nota} />}

          <div className="border-t border-bronze/25 pt-4">
            {lembreteAtivo ? (
              <p className="text-sm text-cinza">
                Lembrete do ritual ligado. <Link href="/perfil" className="text-ouro underline-offset-4 hover:underline">Ajustar</Link>
              </p>
            ) : (
              <PedirAvisos />
            )}
          </div>
        </Painel>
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
