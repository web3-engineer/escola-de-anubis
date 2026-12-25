import Link from "next/link";
import { tituloCurto } from "@/lib/biblioteca/capa";
import type { ObraResumo } from "@/lib/biblioteca/carregar";
import { Livro, type LivroNaEstante } from "./Livro";

/** Uma estante: livros em pé sobre uma prateleira de madeira, cada um com o nome embaixo. O livro abre a leitura; o nome leva à ficha. `raiz` troca o endereço, para quem visita. */
export function Estante({ nome, livros, raiz = "/biblioteca/textos" }: { nome: string; raiz?: string; livros: (LivroNaEstante & Partial<Pick<ObraResumo, "serie" | "ordem">>)[] }) {
  return (
    <section aria-label={nome}>
      <h3 className="mb-4 font-titulo text-sm tracking-wide text-brasa">{nome}</h3>
      <ul className="grid grid-cols-2 gap-x-5 gap-y-6 sm:grid-cols-4 md:grid-cols-3 lg:grid-cols-5">
        {livros.map((o) => (
          <li key={o.obra} className="flex flex-col items-center">
            <div className="livro-prateleira w-full">
              <Livro o={o} raiz={raiz} />
            </div>
            <Link href={`${raiz}/${o.obra}`} className="mt-5 line-clamp-3 max-w-[9rem] py-1 text-center font-leitura text-[1rem] leading-tight text-pergaminho/90 underline-offset-4 hover:text-ouro hover:underline">
              {o.serie ? `${tituloCurto(o.titulo)}${o.ordem ? ` · ${o.ordem}` : ""}` : tituloCurto(o.titulo)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
