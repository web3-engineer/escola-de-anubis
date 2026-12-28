"use client";

import Link from "next/link";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { PedirAvisos } from "@/components/avisos/PedirAvisos";
import { BotaoLink, Botao } from "@/components/ui/Botao";
import { tirarCartaDoDia, type Tiragem } from "@/lib/ritual/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import type { LeituraDoDia } from "@/lib/ritual/leitura";
import { cartasRestantes, MENSAGEM_LIMITE } from "@/lib/ritual/limite";
import { tituloDaCarta } from "@/lib/ritual/titulo";
import type { DiaVigilia } from "@/lib/ritual/vigilia";
import { AstroGlifo } from "./AstroGlifo";
import { Carta } from "./Carta";
import { CartaArte } from "./CartaArte";
import { DuasFaces } from "./DuasFaces";
import { MesaDoRitual } from "./MesaDoRitual";
import { NotaDiario } from "./NotaDiario";
import { ObjetivoCarta } from "./ObjetivoCarta";
import { Poeira } from "./Poeira";
import { useDiaLocal } from "./useDiaLocal";
import { Vigilia } from "./Vigilia";

export type ResultadoRitual = { tiragem: Tiragem; leitura: LeituraDoDia; /** Quantas cartas saíram no dia desta. */ feitas: number };

/**
 * O ritual do dia: o baralho que se embaralha com um toque, a carta que vira e, em "Revelar significado", o outro lado
 * dela, com a leitura. Se a última tiragem é de hoje no fuso do aparelho, a carta já está na mesa,
 * e dali se tira outra, até o limite do dia. O sorteio é do banco.
 */
export function Ritual({ direto = false, ultima, vigilia, temMapa, lembreteAtivo }: { /** Chegou pelo toque na carta: a mesa já abre, enquanto houver cartas no dia. */ direto?: boolean; ultima: ResultadoRitual | null; vigilia: { dias: DiaVigilia[]; inicio: number }; temMapa: boolean; lembreteAtivo: boolean }) {
  const local = useDiaLocal();
  const [resultado, setResultado] = useState<ResultadoRitual | null>(null);
  // A carta que ficou guardada enquanto a pessoa tira outra.
  const [guardada, setGuardada] = useState<ResultadoRitual | null>(null);
  const [revelada, setRevelada] = useState(false);
  const [cartaSelecionada, setCartaSelecionada] = useState(false);
  const [virou, setVirou] = useState(false);
  const [significado, setSignificado] = useState(false);
  const mesa = useRef<HTMLElement>(null);
  const [erro, setErro] = useState<string>();
  const [tentativa, setTentativa] = useState(0);
  const [anotando, setAnotando] = useState(false);
  const [conclusoes, setConclusoes] = useState<Record<string, boolean>>({});
  const mudouObjetivo = (id: string, concluida: boolean) => setConclusoes((antes) => ({ ...antes, [id]: concluida }));
  const [pendente, iniciar] = useTransition();

  const deHoje = local && ultima && ultima.tiragem.dia === local.hoje ? ultima : null;
  const atual = resultado ?? (guardada ? null : deHoje);
  // O toque que trouxe a pessoa abre a mesa também depois da primeira carta do dia: a de hoje fica guardada. Decide uma vez,
  // quando o dia do aparelho chega; com as cartas do dia esgotadas, a página mostra a última, com o aviso, sem o jogo.
  const [chegando, setChegando] = useState(direto);
  const [outra, setOutra] = useState(false);
  if (chegando && local) {
    setChegando(false);
    if (deHoje && cartasRestantes(deHoje.feitas) > 0) setGuardada(deHoje);
  }
  const restam = atual ? cartasRestantes(atual.feitas) : 0;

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
      setResultado({ tiragem: r.tiragem, leitura: r.leitura, feitas: r.feitas });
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

  function tirarOutra() {
    setOutra(true); // a mesa abre na hora e, daqui em diante, sair dela devolve a carta de antes, e não o Templo
    setGuardada(atual);
    setResultado(null);
    setCartaSelecionada(false);
    setRevelada(false);
    setVirou(false);
    setSignificado(false);
    setAnotando(false);
    setErro(undefined);
    mesa.current?.scrollIntoView({ block: "start" });
  }

  /** Reinicia o baralho sem desmontar o Unity nem interromper a trilha. */
  function outraNaMesa() {
    setOutra(true);
    setGuardada(resultado);
    setResultado(null);
    setErro(undefined);
    setAnotando(false);
  }

  function voltarParaGuardada() {
    setResultado(guardada);
    setGuardada(null);
    setErro(undefined);
    abrirLeitura();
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
          <p className="mt-1 font-leitura text-xl text-pergaminho/95">Respire, leve a sua pergunta em silêncio e escolha uma carta entre as estrelas.</p>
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
            <p className="py-24 text-center font-leitura text-lg text-cinza italic">Alinhando as estrelas…</p>
          ) : mostrandoCarta ? (
            <>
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
                  <Significado leitura={atual.leitura} tiragem={atual.tiragem} concluida={conclusoes[atual.tiragem.id]} aoConcluir={mudouObjetivo}>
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
              {podeRevelar && (
                <div className="mt-6 flex flex-col items-center gap-2 text-center">
                  {restam > 0 ? (
                    <>
                      <Botao type="button" variante="sutil" onClick={tirarOutra}>Tirar outra carta</Botao>
                      <p className="text-sm text-cinza">{restam === 1 ? "Resta 1 carta hoje." : `Restam ${restam} cartas hoje.`}</p>
                    </>
                  ) : (
                    <p className="text-sm text-cinza">{MENSAGEM_LIMITE}</p>
                  )}
                </div>
              )}
            </>
          ) : (
            <div>
              <MesaDoRitual
                direto={direto}
                onDesistir={outra ? voltarParaGuardada : undefined}
                onCortar={cortar}
                sorteada={resultado?.leitura ?? null}
                pendente={pendente}
                erro={erro}
                falhas={tentativa}
                onSelecionada={() => { setCartaSelecionada(true); requestAnimationFrame(() => setRevelada(true)); }}
                onLer={abrirLeitura}
                leitura={resultado && <Significado leitura={resultado.leitura} tiragem={resultado.tiragem} concluida={conclusoes[resultado.tiragem.id]} aoConcluir={mudouObjetivo}>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Botao type="button" variante="sutil" onClick={() => setAnotando((v) => !v)} aria-expanded={anotando}>Anotar</Botao>
                    <BotaoLink href="/oraculo/perguntar?de=ritual" variante="sutil">Pedir ao Oráculo</BotaoLink>
                  </div>
                  {(anotando || resultado.tiragem.nota) && <NotaDiario id={resultado.tiragem.id} notaInicial={resultado.tiragem.nota} />}
                </Significado>}
                onOutra={resultado && cartasRestantes(resultado.feitas) > 0 ? outraNaMesa : undefined}
              />
              {erro && (
                <p role="alert" className="mt-4 text-center text-brasa">
                  {erro}
                </p>
              )}
              {guardada && !pendente && !resultado && (
                <p className="mt-4 text-center text-sm">
                  <button type="button" onClick={voltarParaGuardada} className="py-2 text-ouro underline-offset-4 hover:underline">Voltar à carta anterior</button>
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

/** O outro lado da carta, no mesmo céu da mesa: o nome, o astro que a rege, o que ela diz, o céu do dia e a prática. */
function Significado({ leitura, tiragem, concluida, aoConcluir, children }: { leitura: LeituraDoDia; tiragem: Tiragem; concluida?: boolean; aoConcluir: (id: string, valor: boolean) => void; children: ReactNode }) {
  const { carta, invertida, frases, encontro } = leitura;
  return (
    <article className="significado">
      <div aria-hidden className="significado-carta"><CartaArte carta={carta} className={invertida ? "rotate-180" : ""} /></div>
      <h1 className="text-center font-titulo text-[clamp(1.8rem,8vw,2.4rem)] leading-tight text-ouro">
        {carta.titulo}
        {invertida && <span className="block font-leitura text-[1.3rem] italic"><span className="sr-only">, </span>invertida</span>}
      </h1>
      <p className="text-center font-leitura text-[1.45rem] leading-snug text-balance text-pergaminho">{carta.resumo}</p>
      <p className="regencia"><AstroGlifo astro={carta.astro} />{carta.regencia}</p>
      <p className="font-leitura text-xl leading-relaxed text-pergaminho/95">{invertida ? carta.sombra : carta.luz}</p>
      <div>
        <h2 className="font-titulo text-[1.05rem] text-ouro">O céu de hoje</h2>
        <p className="mt-1 font-leitura text-lg leading-relaxed text-pergaminho/95">{frases.lua}</p>
        {frases.transito && <p className="mt-1 font-leitura text-lg leading-relaxed text-pergaminho/95">{frases.transito}</p>}
        {encontro && <p className="mt-2 font-leitura text-lg leading-relaxed text-ouro italic">{encontro}</p>}
      </div>
      <ObjetivoCarta key={tiragem.id} objetivo={{ id: tiragem.id, dia: tiragem.dia, titulo: tituloDaCarta(carta.titulo, invertida), pratica: carta.pratica, concluida: concluida ?? tiragem.pratica_concluida ?? false }} aoMudar={(valor) => aoConcluir(tiragem.id, valor)} />
      {children}
    </article>
  );
}
