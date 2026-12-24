"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { LinkLeitura } from "@/components/biblioteca/LinkLeitura";
import { IconeSeta } from "@/components/nav/icones";
import { Painel } from "@/components/ui/Painel";
import { lerUltimoVerbete, listarProgressos } from "@/lib/biblioteca/preferencias";

const semAssinatura = () => () => {};
type Obra = { titulo: string; capitulos: number; capa: string | null; cor: string; capaTitulo: boolean };
type Retrato = { livros: { obra: string; cap: number; ancora: string }[]; verbete: string | null };
/** O livro que a Escola pediu e a pessoa ainda não leu. */
export type LivroDoTrabalho = { titulo: string; autor?: string; capa?: string; cor?: string; texto: string; href: string; estudo: string; novo: boolean };
/** O livro para quem ainda não começou nenhum. */
const PRIMEIRO = "kybalion";
const CABEM = 2;

/** Os livros que a pessoa está lendo neste aparelho, sempre à mão. Quem não começou nenhum encontra por onde começar. */
export function RetomarEstudos({ obras, verbetes, trabalho }: { obras: Record<string, Obra>; verbetes: Record<string, string>; trabalho: LivroDoTrabalho | null }) {
  // Texto (não objeto) como retrato, para o React comparar por valor. No servidor ainda não se sabe: fica vazio.
  const retrato = useSyncExternalStore(
    semAssinatura,
    () => {
      const livros = listarProgressos().filter((p) => obras[p.obra] && p.cap >= 1 && p.cap <= obras[p.obra]!.capitulos).slice(0, CABEM);
      const v = lerUltimoVerbete();
      return JSON.stringify({ livros: livros.map(({ obra, cap, ancora }) => ({ obra, cap, ancora })), verbete: v && verbetes[v.slug] ? v.slug : null } satisfies Retrato);
    },
    () => null,
  );
  const r = retrato === null ? null : (JSON.parse(retrato) as Retrato);
  const inicio = obras[PRIMEIRO] ? PRIMEIRO : Object.keys(obras)[0];
  return (
    <Painel className="p-5!">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-titulo text-[1.15rem] text-ouro">{r && r.livros.length === 0 ? "Começar os estudos" : "Retomar os estudos"}</h2>
        <Link href="/biblioteca" className="shrink-0 py-1 text-sm text-cinza hover:text-pergaminho">Biblioteca</Link>
      </div>
      {trabalho && <Trabalho t={trabalho} />}
      <ul className={`mt-2 divide-y divide-bronze/15 ${trabalho ? "" : "min-h-20"}`}>
        {r?.livros.map((l) => {
          const o = obras[l.obra]!;
          return <Leitura key={l.obra} o={o} href={`/biblioteca/textos/${l.obra}/${l.cap}#${l.ancora}`} texto={`Capítulo ${l.cap} de ${o.capitulos}`} parte={l.cap / o.capitulos} />;
        })}
        {r && r.livros.length === 0 && inicio && !trabalho && <Leitura o={obras[inicio]!} href={`/biblioteca/textos/${inicio}`} texto="Um bom livro para começar" />}
        {r?.verbete && (
          <li>
            <Link href={`/biblioteca/v/${r.verbete}`} className="block py-3 font-leitura text-[1.05rem] text-pergaminho/95 hover:text-ouro">Voltar ao verbete <em>{verbetes[r.verbete]}</em></Link>
          </li>
        )}
      </ul>
    </Painel>
  );
}

function Trabalho({ t }: { t: LivroDoTrabalho }) {
  return (
    <LinkLeitura href={t.href} livro={{ titulo: t.titulo, autor: t.autor, capa: t.capa, cor: t.cor }} className="livro-trabalho group mt-3 flex items-center gap-4 p-4">
      <span aria-hidden data-capa className="relative block h-32 w-[5.4rem] shrink-0 overflow-hidden rounded-[3px] border border-[#d6b46a]/60 shadow-lg" style={{ background: t.cor ?? "#3a2a2a" }}>
        {t.capa && <Image src={t.capa} alt="" fill sizes="88px" className="object-cover" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm text-ouro">O livro do trabalho{t.novo && <span className="bolinha"><span className="sr-only">Novo</span></span>}</span>
        <span className="mt-0.5 block font-titulo text-[1.2rem] leading-tight wrap-anywhere text-pergaminho">{t.titulo}</span>
        {t.autor && <span className="block text-sm text-cinza">{t.autor}</span>}
        <span className="mt-1.5 line-clamp-2 block font-leitura text-[1.05rem] leading-snug text-pergaminho/90 italic">{t.texto}</span>
        <span className="mt-2 inline-flex items-center gap-1.5 font-titulo text-[0.95rem] text-ouro">Ler agora <span className="transition-transform group-hover:translate-x-1"><IconeSeta /></span></span>
      </span>
    </LinkLeitura>
  );
}

function Leitura({ o, href, texto, parte }: { o: Obra; href: string; texto: string; parte?: number }) {
  return (
    <li>
      <LinkLeitura href={href} livro={o} className="group flex items-center gap-4 py-3">
        <span aria-hidden data-capa className="relative block h-16 w-11 shrink-0 overflow-hidden rounded-[2px] border border-[#d6b46a]/40 shadow-md" style={{ background: o.cor }}>
          {o.capa && <Image src={o.capa} alt="" fill sizes="44px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-leitura text-[1.2rem] leading-snug text-pergaminho">{o.titulo}</span>
          <span className="block text-sm text-cinza">{texto}</span>
          {parte !== undefined && <span aria-hidden className="mt-1.5 block h-0.5 rounded-full bg-bronze/25"><span className="block h-full rounded-full bg-ouro" style={{ width: `${parte * 100}%` }} /></span>}
        </span>
        <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
      </LinkLeitura>
    </li>
  );
}
