import Image from "next/image";
import { CapaDesenhada } from "@/components/biblioteca/CapaDesenhada";
import { tituloCurto } from "@/lib/biblioteca/capa";
import type { Livro } from "@/lib/estudos/etapas";

/** As capas da Biblioteca: tocar numa põe o livro no estudo, tocar de novo tira. */
export function EscolherLivros({ livros, escolhidos, cheio, aoTocar }: { livros: Livro[]; escolhidos: string[]; cheio: boolean; aoTocar: (slug: string) => void }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(4.75rem,1fr))] gap-x-3 gap-y-4 sm:grid-cols-[repeat(auto-fill,minmax(6rem,1fr))]">
      {livros.map((l) => {
        const sim = escolhidos.includes(l.slug);
        return (
          <li key={l.slug}>
            <button type="button" aria-pressed={sim} aria-label={tituloCurto(l.titulo)} title={l.titulo} disabled={!sim && cheio} onClick={() => aoTocar(l.slug)} className="group block w-full text-left disabled:opacity-40">
              <span className={`relative block aspect-[5/7] w-full overflow-hidden rounded-[2px_4px_4px_2px] shadow-md outline-2 outline-offset-2 transition-[outline-color,opacity] ${sim ? "outline-ouro" : "opacity-75 outline-transparent group-hover:opacity-100"}`} style={{ background: l.cor ?? "#3a2a2a" }}>
                {l.capa && <Image src={l.capa} alt="" fill sizes="110px" className="object-cover" />}
                {(!l.capa || l.capaTitulo) && <span className="absolute inset-0 block max-sm:[&_span]:text-[0.5rem]!"><CapaDesenhada titulo={l.titulo} cor={l.cor ?? "#3a2a2a"} sobreCapaReal={Boolean(l.capa)} /></span>}
                {sim && <span aria-hidden className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full bg-ouro text-sm text-noite">✓</span>}
              </span>
              <span className={`mt-2 block text-sm leading-tight ${sim ? "text-ouro" : "text-cinza group-hover:text-pergaminho"}`}>{tituloCurto(l.titulo)}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
