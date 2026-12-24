"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { validarConvite } from "@/app/rito/acoes";
import { Cartao } from "@/components/rito/Cartao";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Passagem } from "@/components/rito/Passagem";
import { Simbolo, Totens } from "@/components/rito/Totens";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Aviso18 } from "@/components/ui/Aviso18";
import { Entrada } from "@/components/ui/Campo";
import { MARCO } from "@/lib/rito/cena";
import { cruzarLimiar, useLimiar } from "@/lib/rito/limiar";
import type { Camada } from "@/lib/rito/mandala";

type Props = { portaAberta: boolean; codigoInicial: string };

/** O começo do rito. Quem chega direto num link de convite passa antes pela abertura. */
export function RitoConvite(p: Props) {
  const cruzou = useLimiar();
  const calmo = useMenosMovimento();
  const [abrindo, setAbrindo] = useState(false);
  if (cruzou === null) return null;
  if (cruzou) return <Porta {...p} />;
  return (
    <>
      <Cartao
        chave="limiar"
        titulo="Escola de Anúbis"
        ajuda={p.codigoInicial ? "Alguém da casa abriu a porta para você. Atravesse quando estiver pronto." : "Atravesse quando estiver pronto."}
        acesas={0}
        rotulo="Iniciar meus estudos"
        aoSeguir={() => (calmo ? cruzarLimiar() : setAbrindo(true))}
      >
        <Aviso18 />
        <p className="mt-5 text-center">
          <Link href="/rito/entrar" className="text-sm text-pergaminho/80 underline underline-offset-4 hover:text-ouro">
            Já sou aluno
          </Link>
        </p>
      </Cartao>
      {abrindo && <Passagem aoTerminar={cruzarLimiar} />}
    </>
  );
}

/**
 * O totem da porta. A cada placa apertada as engrenagens dão uma volta: (o código, com a Escola fechada,) a idade e os princípios.
 * Atravessado, ele fica para baixo e a pessoa sobe para o nome (RitoCredencial).
 */
function Porta({ portaAberta, codigoInicial }: Props) {
  const pedeCodigo = !portaAberta && !codigoInicial;
  const passos: Passo[] = pedeCodigo ? ["codigo", "idade", "principios"] : ["idade", "principios"];
  const [codigo, setCodigo] = useState(codigoInicial);
  const [passo, setPasso] = useState<Passo>(passos[0]!);
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => campo === "codigo" && setPasso("codigo"));
  const ir = (p: Passo) => {
    setErro(undefined);
    setPasso(p);
  };
  const anterior = passos[passos.indexOf(passo) - 1];
  const comum = {
    lugar: 0,
    etapa: passo,
    ordem: ORDEM[passo],
    selados: [],
    acesas: MARCO.principios,
    desenho: ["principios", passo === "principios" ? (ocupado ? 1 : 0.5) : 0] as [Camada, number],
    nasce: true,
    erro,
    ocupado,
    aoVoltar: anterior && (() => ir(anterior)),
  };

  if (passo === "codigo") {
    return (
      <Totens
        {...comum}
        titulo="Quem abriu a porta para você?"
        ajuda={portaAberta ? "Escreva o código que recebeu. Sem código, deixe em branco e siga." : "A Escola é fechada: você entra pelo código que alguém da casa te deu."}
        aoSeguir={() => (codigo.trim() || portaAberta ? ir("idade") : setErro("Digite o código do convite."))}
      >
        <label htmlFor="codigo" className="sr-only">Código do convite</label>
        <Entrada id="codigo" data-foco value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ANUBIS-…" className="font-titulo tracking-[0.12em] uppercase" />
      </Totens>
    );
  }
  if (passo === "idade") {
    return (
      <Totens {...comum} titulo="Você tem 18 anos ou mais?" ajuda="A Escola é só para maiores de 18 anos." rotulo="Sim, eu tenho" aoSeguir={() => ir("principios")}>
        <Simbolo lugar={0} />
      </Totens>
    );
  }
  return (
    <Totens
      {...comum}
      titulo="Os princípios da casa"
      rotulo={ocupado ? "Abrindo a porta…" : "Eu aceito"}
      // A idade e os princípios foram confirmados cada um na sua placa: só se chega aqui passando pelas duas.
      aoSeguir={() => enviar(() => validarConvite({}, paraForm({ codigo, maior18: true, termos: true })))}
    >
      <div className="totem-principios">
        {PRINCIPIOS.map((p, i) => <p key={p} className="brota" style={{ "--vez": `${0.3 + i * 0.45}s` } as CSSProperties}>{p}</p>)}
      </div>
    </Totens>
  );
}

type Passo = "codigo" | "idade" | "principios";
const ORDEM: Record<Passo, number> = { codigo: 0, idade: 1, principios: 2 };

const PRINCIPIOS = [
  "Aqui toda tradição é respeitada.",
  "Ninguém aqui promete cura.",
  "O seu nascimento e as suas conversas com o Oráculo, só você vê.",
];
