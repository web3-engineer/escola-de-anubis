"use client";

import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { validarConvite } from "@/app/rito/acoes";
import { Cartao } from "@/components/rito/Cartao";
import { Desdobra } from "@/components/rito/Desdobra";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { Passagem } from "@/components/rito/Passagem";
import { paraForm, useEnvio } from "@/components/rito/useEnvio";
import { Aviso18 } from "@/components/ui/Aviso18";
import { Entrada, Rotulo } from "@/components/ui/Campo";
import { MARCO } from "@/lib/rito/cena";
import { cruzarLimiar, useLimiar } from "@/lib/rito/limiar";

type Props = { portaAberta: boolean; codigoInicial: string };

/** Os primeiros cartões do rito. Quem chega direto num link de convite passa antes pela abertura. */
export function RitoConvite(p: Props) {
  const cruzou = useLimiar();
  const calmo = useMenosMovimento();
  const [abrindo, setAbrindo] = useState(false);
  if (cruzou === null) return null;
  if (cruzou) return <Cartoes {...p} />;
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

function Cartoes({ portaAberta, codigoInicial }: Props) {
  const [codigo, setCodigo] = useState(codigoInicial);
  const [maior18, setMaior18] = useState(false);
  const [termos, setTermos] = useState(false);
  /** Até onde o termo já se abriu: 0 só a idade, 1 os princípios, 2 a porta. Não volta atrás. */
  const [visto, setVisto] = useState(0);
  const calmo = useMenosMovimento();
  const [passo, setPasso] = useState<"codigo" | "principios">(!portaAberta && !codigoInicial ? "codigo" : "principios");
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => campo === "codigo" && setPasso("codigo"));

  if (passo === "codigo") {
    return (
      <Cartao
        chave="codigo"
        nasce
        titulo="Quem abriu a porta para você?"
        ajuda={portaAberta ? "Escreva o código que recebeu. Sem código, deixe em branco e siga." : "A Escola é fechada: você entra pelo código que alguém da casa te deu."}
        acesas={MARCO.principios}
        erro={erro}
        aoSeguir={() => {
          if (!codigo.trim() && !portaAberta) return setErro("Digite o código do convite.");
          setErro(undefined);
          setPasso("principios");
        }}
      >
        <Rotulo htmlFor="codigo">Código do convite</Rotulo>
        <Entrada id="codigo" data-foco value={codigo} onChange={(e) => setCodigo(e.target.value)} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ANUBIS-…" className="font-titulo tracking-[0.12em] uppercase" />
      </Cartao>
    );
  }

  return (
    <Cartao
      chave="principios"
      nasce
      titulo="Antes de atravessar"
      acesas={MARCO.principios}
      desenho={["principios", (Number(maior18) + Number(termos)) / 2]}
      erro={erro}
      ocupado={ocupado}
      pronto={calmo || visto >= 2}
      rotulo={ocupado ? "Conferindo…" : "Atravessar"}
      aoSeguir={() => enviar(() => validarConvite({}, paraForm({ codigo, maior18, termos })))}
      aoVoltar={!portaAberta && !codigoInicial ? () => setPasso("codigo") : undefined}
    >
      <div className="font-leitura text-[1.3rem] leading-snug text-pergaminho">
        <Selo marcado={maior18} aoMarcar={(v) => { setMaior18(v); if (v) setVisto((n) => Math.max(n, termos ? 2 : 1)); }}>Tenho 18 anos ou mais.</Selo>
        <Desdobra aberto={calmo || visto >= 1}>
          <div className="space-y-4 pt-7 text-center text-balance">
            {PRINCIPIOS.map((p, i) => <p key={p} className="brota" style={vez(0.5 + i * 1.1)}>{p}</p>)}
          </div>
          <div className="pt-7">
            <Selo marcado={termos} aoMarcar={(v) => { setTermos(v); if (v) setVisto(2); }} vez={0.5 + PRINCIPIOS.length * 1.1}>Aceito estes princípios.</Selo>
          </div>
        </Desdobra>
      </div>
    </Cartao>
  );
}

const PRINCIPIOS = [
  "Aqui toda tradição é respeitada.",
  "Ninguém aqui promete cura.",
  "O que é íntimo continua seu: o seu nascimento e as suas conversas com o Oráculo, só você vê.",
];

const vez = (s: number) => ({ "--vez": `${s}s` }) as CSSProperties;

/** Uma promessa que se sela com o toque: o círculo se enche de ouro. */
function Selo({ marcado, aoMarcar, vez: quando, children }: { marcado: boolean; aoMarcar: (v: boolean) => void; vez?: number; children: ReactNode }) {
  return (
    <label className={`${quando === undefined ? "" : "brota"} flex cursor-pointer items-center gap-4 py-1`} style={quando === undefined ? undefined : vez(quando)}>
      <input type="checkbox" checked={marcado} onChange={(e) => aoMarcar(e.target.checked)} className="selo-caixa" />
      <strong className="font-semibold">{children}</strong>
    </label>
  );
}
