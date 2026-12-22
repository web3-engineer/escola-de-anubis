"use client";

import Link from "next/link";
import { useState } from "react";
import { validarConvite } from "@/app/rito/acoes";
import { Abertura } from "@/components/rito/Abertura";
import { Cartao } from "@/components/rito/Cartao";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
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
      {abrindo && <Abertura aoTerminar={cruzarLimiar} />}
    </>
  );
}

function Cartoes({ portaAberta, codigoInicial }: Props) {
  const [codigo, setCodigo] = useState(codigoInicial);
  const [maior18, setMaior18] = useState(false);
  const [termos, setTermos] = useState(false);
  const [passo, setPasso] = useState<"codigo" | "principios">(!portaAberta && !codigoInicial ? "codigo" : "principios");
  const { erro, setErro, ocupado, enviar } = useEnvio((campo) => campo === "codigo" && setPasso("codigo"));

  if (passo === "codigo") {
    return (
      <Cartao
        chave="codigo"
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

  const caixa = "flex cursor-pointer items-start gap-3";
  return (
    <Cartao
      chave="principios"
      titulo="Antes de atravessar"
      acesas={MARCO.principios}
      desenho={["principios", (Number(maior18) + Number(termos)) / 2]}
      erro={erro}
      ocupado={ocupado}
      rotulo={ocupado ? "Conferindo…" : "Atravessar"}
      aoSeguir={() => enviar(() => validarConvite({}, paraForm({ codigo, maior18, termos })))}
      aoVoltar={!portaAberta && !codigoInicial ? () => setPasso("codigo") : undefined}
    >
      <div className="space-y-4 font-leitura text-lg text-pergaminho/95">
        <label className={caixa}>
          <input type="checkbox" checked={maior18} onChange={(e) => setMaior18(e.target.checked)} className="mt-1.5 size-4 shrink-0 accent-[var(--color-brasa)]" />
          <strong className="text-pergaminho">Tenho 18 anos ou mais.</strong>
        </label>
        <label className={caixa}>
          <input type="checkbox" checked={termos} onChange={(e) => setTermos(e.target.checked)} className="mt-1.5 size-4 shrink-0 accent-[var(--color-brasa)]" />
          <span>Aceito os princípios da Escola: respeito às tradições, nada de promessa de cura, e o que é íntimo continua meu (nascimento e conversas com o Oráculo só eu vejo).</span>
        </label>
        {portaAberta && !codigoInicial && (
          <button type="button" onClick={() => setPasso("codigo")} className="text-base text-pergaminho/80 underline underline-offset-4 hover:text-ouro">
            Tenho um código de convite
          </button>
        )}
      </div>
    </Cartao>
  );
}
