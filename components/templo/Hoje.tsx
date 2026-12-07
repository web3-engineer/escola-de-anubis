import { NOME_FASE } from "@/lib/astro/luaDoDia";
import { dataPorExtenso, faseDoCiclo, PALAVRAS_FASE, regenteDoDia } from "@/lib/templo/dia";
import { IconeFase } from "./IconeFase";

/** Força o símbolo planetário como texto (no iPhone, ♂ e ♀ viram emoji sem isso). */
export const comoTexto = (simbolo: string) => `${simbolo}︎`;

function Asas() {
  return (
    <svg viewBox="0 0 32 24" width="36" height="27" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" aria-hidden>
      <path d="M14.5 18C10 18 4 14 2 5c3 2.5 6 3 8 3.5M14.5 18c-3 0-7-3-8.5-7M14.5 18c-2 0-4.5-1.5-5.5-4" />
      <path d="M17.5 18c4.5 0 10.5-4 12.5-13-3 2.5-6 3-8 3.5M17.5 18c3 0 7-3 8.5-7M17.5 18c2 0 4.5-1.5 5.5-4" />
    </svg>
  );
}

const ROTULO = "font-titulo text-[0.56rem] leading-snug tracking-[0.14em] text-cinza uppercase min-[380px]:text-[0.62rem]";

/** O céu de hoje (dia de São Paulo): arcanjo e planeta regentes do dia e a fase da Lua agora. */
export function Hoje() {
  const agora = new Date();
  const regente = regenteDoDia(agora);
  const fase = faseDoCiclo(agora);
  return (
    <section aria-labelledby="hoje-titulo" className="vidro px-3 pt-4 pb-5 sm:px-5">
      <h2 id="hoje-titulo" className="px-2 font-titulo text-[0.78rem] tracking-[0.25em] text-pergaminho uppercase">
        Hoje, {dataPorExtenso(agora)}
      </h2>
      <dl className="mt-4 grid grid-cols-3 divide-x divide-bronze/30 text-center">
        <div className="flex flex-col items-center gap-1.5 px-1.5">
          <span className="flex h-8 items-center text-ouro"><Asas /></span>
          <dt className={ROTULO}>Arcanjo do dia</dt>
          <dd className="font-leitura text-[1.15rem] text-ouro italic">{regente.arcanjo}</dd>
        </div>
        <div className="flex flex-col items-center gap-1.5 px-1.5">
          <span aria-hidden className="flex h-8 items-center font-leitura text-[2.5rem] leading-none text-ouro">{comoTexto(regente.simbolo)}</span>
          <dt className={ROTULO}>Influência planetária</dt>
          <dd className="font-leitura text-[1.15rem] text-pergaminho italic">{regente.nome}</dd>
          <dd className="font-leitura text-[0.92rem] leading-snug text-cinza italic">({regente.palavras})</dd>
        </div>
        <div className="flex flex-col items-center gap-1.5 px-1.5">
          <span className="flex h-8 items-center text-ouro"><IconeFase fase={fase} /></span>
          <dt className={ROTULO}>Fase lunar</dt>
          <dd className="font-leitura text-[1.15rem] text-pergaminho italic">{NOME_FASE[fase]}</dd>
          <dd className="font-leitura text-[0.92rem] leading-snug text-cinza italic">({PALAVRAS_FASE[fase]})</dd>
        </div>
      </dl>
    </section>
  );
}
