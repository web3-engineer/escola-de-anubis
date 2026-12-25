"use client";

import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { Roda } from "@/components/selo/Roda";
import { Estande } from "@/components/templo/Estande";
import type { Mapa } from "@/lib/astro/tipos";

export type LeituraDoMapa = { id: string; /** O nome curto, no botão. */ nome: string; glifo?: string; titulo: string; onde: string; conteudo: ReactNode };

/** O mapa em exposição: um toque num astro (ou no nome dele) abre a leitura logo abaixo. */
export function MapaVivo({ nome, resumo, mapa, leituras }: { nome: string; resumo: string; mapa: Mapa; leituras: LeituraDoMapa[] }) {
  const [id, setId] = useState("sol");
  const texto = useRef<HTMLDivElement>(null);
  const atual = leituras.find((l) => l.id === id) ?? leituras[0]!;
  const i = leituras.indexOf(atual), seguinte = leituras[i + 1];
  const abrir = (novo: string) => { if (leituras.some((l) => l.id === novo)) setId(novo); };

  return (
    <article className="objeto-texto tela-larga space-y-8">
      <Estande
        titulo="Meu Mapa Astral"
        placa={
          <>
            <p className="estande-nome">{atual.titulo}</p>
            <p>{atual.onde}</p>
          </>
        }
      >
        <Roda mapa={mapa} escolhido={atual.id} aoEscolher={abrir} />
      </Estande>

      <div className="space-y-8">
      <div className="text-center">
        <p className="font-titulo text-[1.25rem] wrap-anywhere text-ouro">{nome}</p>
        <p className="mt-1 font-leitura text-lg text-balance text-pergaminho/95">{resumo}</p>
      </div>

      {!mapa.horaConhecida && (
        <p className="text-center text-[1rem] text-pergaminho/85">
          Sem a hora do nascimento, o mapa não mostra Ascendente, casas, aspectos nem Raio da Alma, e a roda usa o meio-dia local.{" "}
          <Link href="/rito/nascimento" className="text-ouro underline-offset-4 hover:underline">Informar a hora</Link>
        </p>
      )}

      <div role="group" aria-label="O que ler" className="flex flex-wrap justify-center gap-2">
        {leituras.map((l) => (
          <button key={l.id} type="button" aria-pressed={l.id === atual.id} onClick={() => abrir(l.id)} className="mapa-escolha">
            {l.glifo && <span aria-hidden className="font-leitura text-[1.35rem] leading-none">{l.glifo}</span>}{l.nome}
          </button>
        ))}
      </div>

      <div ref={texto} className="scroll-mt-24">
        {leituras.map((l) => <div key={l.id} hidden={l.id !== atual.id} className="mapa-leitura">{l.conteudo}</div>)}
        {seguinte && (
          <button type="button" onClick={() => { abrir(seguinte.id); texto.current?.scrollIntoView({ block: "start", behavior: "smooth" }); }} className="mt-2 min-h-11 font-titulo text-[1.05rem] text-ouro underline-offset-4 hover:underline">
            Continuar: {seguinte.titulo}
          </button>
        )}
      </div>
      </div>
    </article>
  );
}
