import Image from "next/image";
import type { ReactNode } from "react";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import { dataPorExtenso, diaDaSemana, faseDoCiclo, PALAVRAS_FASE, regenteDoDia } from "@/lib/templo/dia";
import { IconeFase } from "./IconeFase";
import { NomeEmFogo } from "./NomeEmFogo";

/** Força o símbolo planetário como texto (no iPhone, ♂ e ♀ viram emoji sem isso). */
export const comoTexto = (simbolo: string) => `${simbolo}︎`;

/** O topo do Templo: a data, o arcanjo que guarda o dia, o planeta que rege e a Lua de agora (dia de São Paulo). */
export function Hoje({ saudacao }: { saudacao?: string }) {
  const agora = new Date();
  const regente = regenteDoDia(agora);
  const fase = faseDoCiclo(agora);
  return (
    <header>
      <h1 className="text-[0.9rem] font-normal! tracking-normal text-cinza! first-letter:uppercase">{diaDaSemana(agora)}, {dataPorExtenso(agora)}</h1>
      {saudacao && <p className="font-leitura text-[1.15rem] leading-snug wrap-anywhere text-pergaminho italic">{saudacao}</p>}
      <div className="relative text-center">
        <Image
          src="/arte/paginas/templo.webp"
          alt=""
          width={740}
          height={250}
          preload
          sizes="(min-width: 768px) 42rem, 100vw"
          className="arte-topo -mx-5 mt-1 h-auto w-[calc(100%+2.5rem)] max-w-none md:mx-0 md:w-full"
        />
        <div className="hoje-arcanjo relative z-10">
          <p className="text-sm text-cinza">Arcanjo do dia</p>
          <p className="mt-1"><NomeEmFogo nome={regente.arcanjo} /></p>
        </div>
      </div>
      <dl className="mt-2 flex items-start justify-center gap-x-6 text-left">
        <Sinal icone={<span className="font-leitura text-[1.5rem] leading-none">{comoTexto(regente.simbolo)}</span>} rotulo="Influência" nome={regente.nome} palavras={regente.palavras} />
        <Sinal icone={<span className="block [&_svg]:h-5 [&_svg]:w-5"><IconeFase fase={fase} /></span>} rotulo="A lua agora" nome={NOME_FASE[fase]} palavras={PALAVRAS_FASE[fase]} />
      </dl>
    </header>
  );
}

function Sinal({ icone, rotulo, nome, palavras }: { icone: ReactNode; rotulo: string; nome: string; palavras: string }) {
  return (
    <div className="flex max-w-[11.5rem] gap-2">
      <span aria-hidden className="flex h-6 w-6 shrink-0 items-center justify-center text-ouro">{icone}</span>
      <div>
        <dt className="sr-only">{rotulo}</dt>
        <dd className="font-titulo text-[0.95rem] leading-6 text-ouro">{nome}</dd>
        <dd className="font-leitura text-[0.95rem] leading-tight text-balance text-pergaminho/80 italic">{palavras}</dd>
      </div>
    </div>
  );
}
