import { MoonPhase } from "astronomy-engine";
import type { CSSProperties, ReactNode } from "react";
import { NOME_FASE } from "@/lib/astro/luaDoDia";
import { alinhamentoDoDia } from "@/lib/templo/alinhamento";
import { dataEmSaoPaulo, dataPorExtenso, diaDaSemana, faseDoCiclo, PALAVRAS_FASE, regenteDoDia } from "@/lib/templo/dia";
import { CeuDoDia } from "./CeuDoDia";
import { IconeFase } from "./IconeFase";
import { NomeEmFogo } from "./NomeEmFogo";
import { RodaDosPortais } from "./RodaDosPortais";

/** Força o símbolo planetário como texto (no iPhone, ♂ e ♀ viram emoji sem isso). */
export const comoTexto = (simbolo: string) => `${simbolo}︎`;

/** O topo do Templo: primeiro o céu de hoje e o seu encontro mais forte; depois, o arcanjo, o planeta que rege e a Lua (dia de São Paulo). */
export function Hoje({ saudacao }: { saudacao?: string }) {
  const agora = new Date();
  const regente = regenteDoDia(agora);
  const fase = faseDoCiclo(agora);
  const { astros, encontros, titulo, frase } = alinhamentoDoDia(agora);
  return (
    <header className="hoje">
      <div className="text-center">
        <h1 className="text-[0.9rem] font-normal! tracking-normal text-cinza! first-letter:uppercase">{diaDaSemana(agora)}, {dataPorExtenso(agora)}</h1>
        {saudacao && <p className="font-leitura text-[1.15rem] leading-snug wrap-anywhere text-pergaminho italic">{saudacao}</p>}
      </div>
      <div className="mt-10 items-center gap-12 md:grid md:grid-cols-[21rem_1fr]">
        <RodaDosPortais angulo={MoonPhase(agora)} dia={dataEmSaoPaulo(agora).dia}>
          <CeuDoDia astros={astros} encontros={encontros} regente={regente.planeta} titulo={titulo} />
        </RodaDosPortais>
        <div className="text-center">
          <div className="hoje-chega mt-14 md:mt-0" style={{ "--vez": "1.4s" } as CSSProperties}>
            <p className="text-sm text-cinza">O céu de hoje</p>
            <h2 className="mt-0.5 font-titulo text-[1.35rem] leading-tight text-ouro">{titulo}</h2>
            <p className="mx-auto mt-1.5 max-w-[24rem] font-leitura text-[1.12rem] leading-snug text-balance text-pergaminho/90 italic">{frase}</p>
          </div>
          <div aria-hidden className="mx-auto mt-5 h-px w-24 bg-gradient-to-r from-transparent via-ouro/60 to-transparent" />
          <div className="hoje-chega mt-4" style={{ "--vez": "2.3s" } as CSSProperties}>
            <p className="text-sm text-cinza">Arcanjo do dia</p>
            <p className="mt-3.5"><NomeEmFogo nome={regente.arcanjo} /></p>
          </div>
          <dl className="hoje-chega mt-3 flex items-start justify-center gap-x-6 text-left" style={{ "--vez": "3s" } as CSSProperties}>
            <Sinal icone={<span className="font-leitura text-[1.5rem] leading-none">{comoTexto(regente.simbolo)}</span>} rotulo="Planeta que rege o dia" nome={regente.nome} palavras={regente.palavras} />
            <Sinal icone={<span className="block [&_svg]:h-5 [&_svg]:w-5"><IconeFase fase={fase} /></span>} rotulo="A lua agora" nome={NOME_FASE[fase]} palavras={PALAVRAS_FASE[fase]} />
          </dl>
        </div>
      </div>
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
