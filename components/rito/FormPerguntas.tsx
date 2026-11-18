"use client";

import { useState, useTransition } from "react";
import { salvarRespostas } from "@/app/rito/acoes";
import { Botao } from "@/components/ui/Botao";
import { Erro } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import type { Pergunta } from "@/lib/desperto/perguntas";

export function FormPerguntas({ perguntas }: { perguntas: Pergunta[] }) {
  const [respostas, setRespostas] = useState<(number | undefined)[]>(() => perguntas.map(() => undefined));
  const [atual, setAtual] = useState(0);
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  const p = perguntas[atual]!;
  const ultima = atual === perguntas.length - 1;
  const completas = respostas.every((r) => r !== undefined);

  function responder(i: number) {
    const novas = respostas.map((r, j) => (j === atual ? i : r));
    setRespostas(novas);
    if (!ultima) setTimeout(() => setAtual((a) => Math.min(a + 1, perguntas.length - 1)), 220);
  }

  function enviar() {
    setErro(undefined);
    iniciar(async () => {
      const r = await salvarRespostas(respostas as number[]);
      if (r?.erro) setErro(r.erro);
    });
  }

  return (
    <Painel>
      <p className="text-center font-titulo text-sm tracking-[0.2em] text-bronze">
        {atual + 1} de {perguntas.length}
      </p>
      <fieldset className="mt-4">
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
                className={`w-full border px-4 py-3 text-left font-leitura text-lg transition-colors ${
                  marcada ? "border-ouro bg-sangue/45 text-pergaminho" : "border-bronze/40 text-pergaminho/95 hover:border-ouro/60"
                }`}
              >
                {o.texto}
              </button>
            );
          })}
        </div>
      </fieldset>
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
  );
}
