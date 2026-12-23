"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Desdobra } from "@/components/rito/Desdobra";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { acender, PONTAS } from "@/lib/rito/cena";
import { preencher, type Camada } from "@/lib/rito/mandala";

type Props = {
  /** Identifica o cartão: ao mudar, o anterior se dissolve e este surge. */
  chave: string;
  titulo: string;
  /** Acima do título (ex.: o símbolo do que se revela). */
  sobre?: ReactNode;
  ajuda?: ReactNode;
  children?: ReactNode;
  erro?: string;
  /** Pontas da roda acesas enquanto este cartão está na tela. */
  acesas: number;
  /** O que este cartão desenha na mandala do fundo e quanto (0 a 1) já está preenchido. */
  desenho?: [camada: Camada, fracao: number];
  /** Sem `aoSeguir` não há botão principal (ex.: uma pergunta segue ao tocar na resposta). */
  aoSeguir?: () => void;
  rotulo?: string;
  /** Falso esconde o botão principal até a pessoa chegar nele. */
  pronto?: boolean;
  ocupado?: boolean;
  aoVoltar?: () => void;
  /** O primeiro cartão depois da abertura nasce da luz que o Olho de Hórus deixou no centro da tela. */
  nasce?: boolean;
};

/** Um cartão do rito: uma coisa por vez, revelada e não jogada na tela. Enter segue. */
export function Cartao(p: Props) {
  const calmo = useMenosMovimento();
  const [primeira] = useState(p.chave);
  useEffect(() => acender(p.acesas), [p.acesas]);
  const [camada, fracao] = p.desenho ?? [];
  const inteira = p.acesas >= PONTAS;
  useEffect(() => {
    if (camada) preencher(camada, fracao);
    else if (inteira) preencher();
  }, [camada, fracao, inteira]);
  if (calmo) return <Corpo key={p.chave} {...p} />;
  return (
    <AnimatePresence mode="wait">
      <Corpo key={p.chave} {...p} movimento={p.nasce && p.chave === primeira ? NASCER : MOVIMENTO} />
    </AnimatePresence>
  );
}

/** Fica no próprio vidro, não num pai: um pai com `filter` impediria o vidro de desfocar a roda atrás dele. */
type Pose = { opacity: number; filter: string; y: number; scale?: number };
const MOVIMENTO: { initial: Pose; animate: Pose; exit: Pose; transition: { duration: number; ease: [number, number, number, number] } } = {
  initial: { opacity: 0, filter: "blur(8px)", y: 14 },
  animate: { opacity: 1, filter: "blur(0px)", y: 0 },
  exit: { opacity: 0, filter: "blur(8px)", y: -10 },
  transition: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
};

const NASCER: typeof MOVIMENTO = {
  ...MOVIMENTO,
  initial: { opacity: 0, filter: "blur(14px)", y: 0, scale: 0.6 },
  animate: { opacity: 1, filter: "blur(0px)", y: 0, scale: 1 },
  transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] },
};

function Corpo({ titulo, sobre, ajuda, children, erro, aoSeguir, rotulo = "Continuar", ocupado = false, pronto = true, aoVoltar, movimento }: Props & { movimento?: typeof MOVIMENTO }) {
  const ref = useRef<HTMLFormElement>(null);
  // Leva o foco para o cartão novo: ao campo, se houver, ou ao título (leitores de tela anunciam a pergunta).
  useEffect(() => {
    const form = ref.current;
    (form?.querySelector<HTMLElement>("[data-foco]") ?? form?.querySelector<HTMLElement>("h1"))?.focus({ preventScroll: true });
  }, []);

  function enviar(e: FormEvent) {
    e.preventDefault();
    if (!ocupado && pronto) aoSeguir?.();
  }

  return (
    <motion.form ref={ref} {...movimento} onSubmit={enviar} noValidate className={`vidro rito-cartao ${movimento === NASCER ? "cartao-nasce" : ""} mx-auto w-full max-w-md px-6 py-8 text-center sm:px-8`}>
      {sobre}
      <h1 tabIndex={-1} className="font-titulo text-[1.5rem] leading-snug tracking-[0.03em] text-ouro outline-none!">
        {titulo}
      </h1>
      {ajuda && <div className="mt-3 font-leitura text-lg leading-snug text-pergaminho/95 italic">{ajuda}</div>}
      {children && <div className="mt-7 text-left">{children}</div>}
      <Erro>{erro}</Erro>
      {aoSeguir && (
        <Desdobra aberto={pronto}>
          <div className="pt-8">
            <Botao type="submit" disabled={ocupado}>
              {rotulo}
            </Botao>
          </div>
        </Desdobra>
      )}
      {aoVoltar && (
        <button type="button" disabled={ocupado} onClick={aoVoltar} className="mt-4 px-4 py-2 text-sm text-pergaminho/80 underline-offset-4 hover:text-ouro hover:underline">
          Voltar
        </button>
      )}
    </motion.form>
  );
}
