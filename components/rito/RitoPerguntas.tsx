"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { salvarRespostas } from "@/app/rito/acoes";
import { Cartao } from "@/components/rito/Cartao";
import { useEnvio } from "@/components/rito/useEnvio";
import { assinaturaDasPerguntas, type Pergunta } from "@/lib/desperto/perguntas";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { desfazerCartao, recuar } from "@/lib/rito/portal";
import { pedirRevelacao } from "@/lib/rito/revelar";
import { soar } from "@/lib/som/efeitos";
import { MARCO } from "@/lib/rito/cena";

/** Pontas acesas na pergunta `i` de `total`: vão das do nascimento às sete, repartidas pelas perguntas. */
const acesasNa = (i: number, total: number) => MARCO.perguntas + Math.floor(((MARCO.selo - 1 - MARCO.perguntas) * i) / total);

/** As perguntas, uma por cartão: tocar na resposta já leva à próxima. `previa` (admin) não grava nada. */
export function RitoPerguntas({ perguntas, previa }: { perguntas: Pergunta[]; previa?: () => void }) {
  const assinatura = assinaturaDasPerguntas(perguntas);
  const [aviso, setAviso] = useState<string>();
  // Se as perguntas mudarem no admin, a nova versão recomeça do zero, com o aviso do porquê.
  return <Sequencia key={assinatura} perguntas={perguntas} assinatura={assinatura} aviso={aviso} aoMudarem={setAviso} previa={previa} />;
}

function Sequencia({ perguntas, assinatura, aviso, aoMudarem, previa }: { perguntas: Pergunta[]; assinatura: string; aviso?: string; aoMudarem: (aviso?: string) => void; previa?: () => void }) {
  const router = useRouter();
  const [respostas, setRespostas] = useState<(number | undefined)[]>(() => perguntas.map(() => undefined));
  const [atual, setAtual] = useState(0);
  const { erro, ocupado, enviar } = useEnvio(() => {});
  const calmo = useMenosMovimento();
  useEffect(() => {
    if (erro) recuar();
  }, [erro]);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(espera.current), []);
  const p = perguntas[atual];
  const voltar = () => {
    clearTimeout(espera.current);
    setAtual(Math.max(0, atual - 1)); // alvo fixo: um toque duplo não volta duas
  };

  if (!p) {
    return (
      <Cartao
        chave="pronto"
        titulo="O seu céu está pronto"
        ajuda="Tudo o que você trouxe foi pesado na balança. Falta só revelar."
        acesas={MARCO.selo}
        erro={erro}
        ocupado={ocupado}
        rotulo={previa ? "Fechar a prévia" : ocupado ? "Pesando o coração…" : "Revelar meu Selo"}
        aoSeguir={() => {
          if (previa) return previa();
          soar("portal");
          pedirRevelacao();
          // O pó do cartão fica girando no anel até o Selo chegar do servidor (ver ViagemDoSelo).
          if (!calmo) desfazerCartao(document.querySelector("main .rito-cartao"), "Pesando o coração…");
          enviar(async () => {
            const r = await salvarRespostas(respostas as number[], assinatura);
            if (r?.mudaram) {
              recuar();
              aoMudarem(r.erro);
              router.refresh();
            }
            return r;
          });
        }}
        aoVoltar={voltar}
      />
    );
  }

  function responder(i: number) {
    clearTimeout(espera.current);
    soar("toque");
    setRespostas((r) => r.map((x, j) => (j === atual ? i : x)));
    // Um respiro para a pessoa ver a resposta acender antes de o próximo cartão surgir.
    espera.current = setTimeout(() => {
      aoMudarem(undefined);
      setAtual(atual + 1);
    }, 420);
  }

  return (
    <Cartao chave={`p${atual}`} titulo={p.texto} ajuda={aviso ?? (atual === 0 ? "Responda com a primeira coisa que vier." : undefined)} acesas={acesasNa(atual, perguntas.length)} desenho={["perguntas", respostas.filter((r) => r !== undefined).length / perguntas.length]} aoVoltar={atual > 0 ? voltar : undefined}>
      <div className="space-y-3">
        {p.opcoes.map((o, i) => {
          const marcada = respostas[atual] === i;
          return (
            <button
              key={o.texto}
              type="button"
              aria-pressed={marcada}
              onClick={() => responder(i)}
              className={`w-full border px-4 py-3 text-left font-leitura text-lg leading-snug transition-colors duration-300 ${marcada ? "border-ouro bg-sangue/45 text-pergaminho" : "border-bronze/40 text-pergaminho/95 hover:border-ouro/70"}`}
            >
              {o.texto}
            </button>
          );
        })}
      </div>
    </Cartao>
  );
}
