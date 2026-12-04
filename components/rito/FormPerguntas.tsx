"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState, useTransition } from "react";
import { salvarRespostas } from "@/app/rito/acoes";
import { FiguraTracos, useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import type { Pergunta } from "@/lib/desperto/perguntas";
import { seloDasRespostas } from "@/lib/tracos/figuras";

export function FormPerguntas({ perguntas }: { perguntas: Pergunta[] }) {
  const [respostas, setRespostas] = useState<(number | undefined)[]>(() => perguntas.map(() => undefined));
  const [atual, setAtual] = useState(0);
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  const menosMovimento = useMenosMovimento();
  const p = perguntas[atual]!;
  const ultima = atual === perguntas.length - 1;
  const completas = respostas.every((r) => r !== undefined);
  // Cada resposta acende a ponta da sua pergunta no selo; com todas, ele se fecha.
  const selo = useMemo(() => seloDasRespostas(respostas), [respostas]);

  function responder(i: number) {
    const novas = respostas.map((r, j) => (j === atual ? i : r));
    setRespostas(novas);
    if (!ultima) setTimeout(() => setAtual((a) => Math.min(a + 1, perguntas.length - 1)), menosMovimento ? 220 : 520);
  }

  function enviar() {
    setErro(undefined);
    iniciar(async () => {
      const r = await salvarRespostas(respostas as number[]);
      if (r?.erro) setErro(r.erro);
    });
  }

  // A pergunta se dissolve num desfoque leve e a próxima surge (sem animação para quem pede menos movimento).
  const passagem = {
    initial: { opacity: 0, filter: "blur(6px)", y: 6 },
    animate: { opacity: 1, filter: "blur(0px)", y: 0 },
    exit: { opacity: 0, filter: "blur(6px)", y: -6 },
    transition: { duration: 0.32, ease: [0.22, 1, 0.36, 1] as const },
  };

  const opcoes = (
    <>
      <legend className="mb-6 text-center font-leitura text-[1.45rem] leading-snug text-pergaminho">{p.texto}</legend>
      <div className="space-y-3">
        {p.opcoes.map((o, i) => {
          const marcada = respostas[atual] === i;
          return (
            <button
              key={o.texto}
              type="button"
              aria-pressed={marcada}
              onClick={() => responder(i)}
              className={`relative w-full border px-4 py-3 text-left font-leitura text-lg transition-colors ${
                marcada ? "border-ouro bg-sangue/45 text-pergaminho" : "border-bronze/40 text-pergaminho/95 hover:border-ouro/60"
              }`}
            >
              {marcada && !menosMovimento && (
                // Fio dourado que percorre a borda da opção escolhida.
                <svg aria-hidden className="pointer-events-none absolute -inset-px h-[calc(100%+2px)] w-[calc(100%+2px)] overflow-visible text-ouro">
                  <motion.rect
                    x="0.5"
                    y="0.5"
                    width="100%"
                    height="100%"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    vectorEffect="non-scaling-stroke"
                    initial={{ pathLength: 0, opacity: 1 }}
                    animate={{ pathLength: 1, opacity: [1, 1, 0] }}
                    transition={{ duration: 0.6, ease: "easeInOut", opacity: { duration: 0.9, times: [0, 0.7, 1] } }}
                  />
                </svg>
              )}
              {o.texto}
            </button>
          );
        })}
      </div>
    </>
  );

  return (
    <div className="relative" data-fechada={completas ? "1" : "0"}>
      <FiguraTracos tracos={selo.tracos} acesos={selo.acesos} fechada={completas} tamanho={selo.tamanho} />
      <div className="relative">
        <Painel>
          <p className="text-center font-titulo text-sm tracking-[0.2em] text-bronze">
            {atual + 1} de {perguntas.length}
          </p>
          {menosMovimento ? (
            <fieldset key={atual} className="mt-4">{opcoes}</fieldset>
          ) : (
            <AnimatePresence mode="wait" initial={false}>
              <motion.fieldset key={atual} className="mt-4" {...passagem}>
                {opcoes}
              </motion.fieldset>
            </AnimatePresence>
          )}
          <Erro>{erro}</Erro>
          <div className="mt-8 flex items-center justify-between">
            <Botao type="button" variante="sutil" disabled={atual === 0} onClick={() => setAtual((a) => a - 1)}>
              Voltar
            </Botao>
            {ultima ? (
              <Botao type="button" disabled={!completas || enviando} onClick={enviar}>
                {enviando ? "Pesando o coração…" : "Revelar meu Selo"}
              </Botao>
            ) : (
              <Botao type="button" variante="sutil" disabled={respostas[atual] === undefined} onClick={() => setAtual((a) => a + 1)}>
                Seguir
              </Botao>
            )}
          </div>
        </Painel>
      </div>
    </div>
  );
}
