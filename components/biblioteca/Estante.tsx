import { tituloCurto } from "@/lib/biblioteca/capa";
import type { ObraResumo } from "@/lib/biblioteca/carregar";
import { Livro } from "./Livro";

/** Uma estante: livros em pé sobre uma prateleira de madeira, cada um com uma legenda curta. */
export function Estante({ nome, livros }: { nome: string; livros: ObraResumo[] }) {
  return (
    <section aria-label={nome}>
      <h3 className="mb-4 font-titulo text-[0.8rem] tracking-[0.2em] text-brasa">{nome.toUpperCase()}</h3>
      <ul className="grid grid-cols-3 gap-x-6 gap-y-6 sm:grid-cols-4 md:grid-cols-5">
        {livros.map((o) => (
          <li key={o.obra} className="flex flex-col items-center">
            <div className="livro-prateleira w-full">
              <Livro o={o} />
            </div>
            <span className="mt-6 line-clamp-2 max-w-[8.5rem] text-center font-leitura text-[0.95rem] leading-tight text-pergaminho/90">
              {o.serie ? `${tituloCurto(o.titulo)}${o.ordem ? ` · ${o.ordem}` : ""}` : tituloCurto(o.titulo)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
