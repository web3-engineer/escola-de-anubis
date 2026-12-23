"use client";

import Image from "next/image";
import Link from "next/link";
import { useSyncExternalStore } from "react";
import { IconeSeta } from "@/components/nav/icones";
import { Painel } from "@/components/ui/Painel";
import { lerUltimoVerbete, listarProgressos } from "@/lib/biblioteca/preferencias";

const semAssinatura = () => () => {};
type Obra = { titulo: string; capitulos: number; capa: string | null; cor: string };
type Retrato = { livros: { obra: string; cap: number; ancora: string }[]; verbete: string | null };
/** O livro para quem ainda não começou nenhum. */
const PRIMEIRO = "kybalion";
const CABEM = 2;

/** Os livros que a pessoa está lendo neste aparelho, sempre à mão. Quem não começou nenhum encontra por onde começar. */
export function RetomarEstudos({ obras, verbetes }: { obras: Record<string, Obra>; verbetes: Record<string, string> }) {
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
      <ul className="mt-2 min-h-20 divide-y divide-bronze/15">
        {r?.livros.map((l) => {
          const o = obras[l.obra]!;
          return <Leitura key={l.obra} o={o} href={`/biblioteca/textos/${l.obra}/${l.cap}#${l.ancora}`} texto={`Capítulo ${l.cap} de ${o.capitulos}`} parte={l.cap / o.capitulos} />;
        })}
        {r && r.livros.length === 0 && inicio && <Leitura o={obras[inicio]!} href={`/biblioteca/textos/${inicio}`} texto="Um bom livro para começar" />}
        {r?.verbete && (
          <li>
            <Link href={`/biblioteca/v/${r.verbete}`} className="block py-3 font-leitura text-[1.05rem] text-pergaminho/95 hover:text-ouro">Voltar ao verbete <em>{verbetes[r.verbete]}</em></Link>
          </li>
        )}
      </ul>
    </Painel>
  );
}

function Leitura({ o, href, texto, parte }: { o: Obra; href: string; texto: string; parte?: number }) {
  return (
    <li>
      <Link href={href} className="group flex items-center gap-4 py-3">
        <span aria-hidden className="relative block h-16 w-11 shrink-0 overflow-hidden rounded-[2px] border border-[#d6b46a]/40 shadow-md" style={{ background: o.cor }}>
          {o.capa && <Image src={o.capa} alt="" fill sizes="44px" className="object-cover" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-leitura text-[1.2rem] leading-snug text-pergaminho">{o.titulo}</span>
          <span className="block text-sm text-cinza">{texto}</span>
          {parte !== undefined && <span aria-hidden className="mt-1.5 block h-0.5 rounded-full bg-bronze/25"><span className="block h-full rounded-full bg-ouro" style={{ width: `${parte * 100}%` }} /></span>}
        </span>
        <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
      </Link>
    </li>
  );
}
