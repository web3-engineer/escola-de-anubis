"use client";

import Link from "next/link";
import { useOptimistic, useState, useSyncExternalStore, useTransition, type CSSProperties, type ReactNode } from "react";
import { LinkLeitura } from "@/components/biblioteca/LinkLeitura";
import { ABRIR_MESA } from "@/components/mesa/CartaoRitual";
import { useDiaLocal } from "@/components/mesa/useDiaLocal";
import { listarProgressos } from "@/lib/biblioteca/preferencias";
import { marcarCuidado } from "@/lib/cuidados/acoes";
import type { CuidadoFeito } from "@/lib/cuidados/consultas";
import { BASTAM, cuidadosDoDia, ESTUDO } from "@/lib/cuidados/cuidados";
import { diaLocal } from "@/lib/ritual/dia";
import { romano } from "@/lib/ritual/romano";
import { CuidadosDeHoje } from "./CuidadosDeHoje";
import { FluxoDosPassos } from "./FluxoDosPassos";

const FRASES = ["O seu dia no Templo está completo.", "Falta um passo no seu dia.", "Faltam dois passos no seu dia.", "Três passos esperam por você hoje."];

/** O livro de quem começa. */
const PRIMEIRO = "kybalion";
const semAssinatura = () => () => {};
const PASSO = "group flex w-full flex-col items-center gap-1.5 px-1 pb-2 text-center";

/** O dia da pessoa: o estudo, a carta e os cuidados. Os passos se abrem aqui mesmo; o estudo de um livro só já abre na página dele, e a carta já abre a mesa. */
export function PassosDeHoje({ carta, passo, cuidados, novidade, missoes, livro, obras }: { carta: { dia: string; titulo: string } | null; passo: string | null; cuidados: CuidadoFeito[]; novidade: boolean; /** Os estudos pedidos pela Escola. Sem nenhum, o passo é a leitura da própria pessoa. */ missoes: ReactNode; /** O livro, quando ele é tudo o que falta estudar. */ livro: string | null; /** Os livros que existem na Biblioteca. */ obras: string[] }) {
  const local = useDiaLocal();
  const [aberto, setAberto] = useState<number | null>(null);
  // O último passo aberto continua desenhado enquanto o painel se recolhe.
  const [visto, setVisto] = useState(0);
  const [erro, setErro] = useState<string>();
  const [, iniciar] = useTransition();
  // Sem estudo pedido, a leitura do dia é o livro que a pessoa já tem aberto neste aparelho.
  const meu = useSyncExternalStore(semAssinatura, () => listarProgressos().find((p) => obras.includes(p.obra))?.obra ?? PRIMEIRO, () => PRIMEIRO);
  const leitura = livro ?? (missoes ? null : `/biblioteca/textos/${meu}`);
  const [marcas, mudar] = useOptimistic(cuidados, (atuais, m: CuidadoFeito & { feito: boolean }) => {
    const outras = atuais.filter((x) => x.dia !== m.dia || x.cuidado !== m.cuidado);
    return m.feito ? [...outras, { dia: m.dia, cuidado: m.cuidado }] : outras;
  });

  const doDia = local ? cuidadosDoDia(local.hoje) : [];
  const feitos = marcas.filter((m) => m.dia === local?.hoje && doDia.some((c) => c.id === m.cuidado)).map((m) => m.cuidado);
  const leu = local !== null && marcas.some((m) => m.dia === local.hoje && m.cuidado === ESTUDO);
  const passos = [
    { nome: "O estudo de hoje", feito: leu || (local !== null && passo !== null && diaLocal(new Date(passo), local.fuso) === local.hoje) },
    { nome: "A carta do dia", feito: local !== null && carta?.dia === local.hoje },
    { nome: "Os cuidados do dia", feito: feitos.length >= BASTAM },
  ];
  const proximo = passos.findIndex((p) => !p.feito);
  const alvo = aberto ?? (proximo < 0 ? passos.length : proximo);

  function marcar(cuidado: string, feito: boolean) {
    if (!local) return;
    iniciar(async () => {
      mudar({ dia: local.hoje, cuidado, feito });
      const r = await marcarCuidado(local.hoje, cuidado, feito).catch(() => ({ ok: false, erro: "Sem conexão. Tente de novo." }));
      setErro(r.ok ? undefined : r.erro);
    });
  }
  function tocar(i: number) {
    setAberto(aberto === i ? null : i);
    setVisto(i);
  }

  const conteudos = [
    <div key="estudo">{missoes}</div>,
    null, // a carta não tem painel: o toque já abre a mesa
    <CuidadosDeHoje key="cuidados" cuidados={doDia} feitos={feitos} marcar={marcar} erro={erro} />,
  ];
  const cara = (p: (typeof passos)[number], i: number) => (
    <>
      <span className="flex h-14 items-center">
        <span className="passo-no" data-feito={p.feito} data-vez={alvo === i}>
          <span aria-hidden>{p.feito ? "✓" : romano(i + 1)}</span>
          {i === 0 && novidade && <span className="bolinha passo-novo"><span className="sr-only">Novo estudo</span></span>}
        </span>
      </span>
      <span className={`text-[0.92rem] leading-tight text-balance transition-colors ${p.feito || alvo === i ? "text-ouro" : "text-pergaminho/90 group-hover:text-ouro"}`}>{p.nome}{p.feito && <span className="sr-only">, feito</span>}</span>
    </>
  );
  return (
    <section aria-labelledby="passos-titulo" className="para-hoje" data-completo={proximo < 0}>
      <h2 id="passos-titulo" className="text-center font-leitura text-[1.3rem] font-normal! text-pergaminho! italic">{FRASES[passos.filter((p) => !p.feito).length]}</h2>
      <div className="relative mt-3">
        <FluxoDosPassos alvo={alvo} passos={passos.length} />
        <ol className="relative grid grid-cols-3">
          {passos.map((p, i) => (
            <li key={p.nome}>
              {i === 0 && leitura ? (
                <LinkLeitura href={leitura} className={PASSO}>{cara(p, i)}</LinkLeitura>
              ) : i === 1 ? (
                <Link href={ABRIR_MESA} className={PASSO}>{cara(p, i)}</Link>
              ) : (
                <button type="button" aria-expanded={aberto === i} aria-controls="passo-aberto" onClick={() => tocar(i)} className={PASSO}>{cara(p, i)}</button>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div id="passo-aberto" className="passo-painel" data-aberto={aberto !== null} inert={aberto === null}>
        <div>
          <div className="vidro passo-luz mt-3 p-5" style={{ "--x": `${((visto + 0.5) / passos.length) * 100}%` } as CSSProperties}>
            {conteudos.map((c, i) => <div key={i} hidden={visto !== i} className="passo-dentro">{c}</div>)}
          </div>
        </div>
      </div>
    </section>
  );
}
