import Link from "next/link";
import { CapaDesenhada } from "@/components/biblioteca/CapaDesenhada";
import { ContinuarLeitura } from "@/components/biblioteca/ContinuarLeitura";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { IDIOMAS } from "@/lib/acervo/temas";
import type { PaginaCaderno } from "@/lib/caderno/tipos";
import { nomeEstante } from "@/lib/biblioteca/estantes";
import { corDoLivro, daEscola, obraDoLivro, type LivroPessoal } from "@/lib/livros/tipos";
import { CuidarDoLivro } from "./CuidarDoLivro";
import { DarAEscola } from "./DarAEscola";

/** Horas de leitura, em passo de meia hora, para quem lê 200 palavras por minuto. */
function tempo(palavras: number): string {
  const meias = Math.round(palavras / 200 / 30);
  if (meias < 2) return "menos de uma hora de leitura";
  return `cerca de ${String(meias / 2).replace(".", ",")} ${meias < 4 ? "hora" : "horas"} de leitura`;
}

/** A ficha de um livro colocado aqui: pela própria pessoa, só para ela, ou pelo admin, para todos. */
export function FichaDoMeuLivro({ livro, notas, admin }: { livro: LivroPessoal; notas: PaginaCaderno[]; admin: boolean }) {
  const obra = obraDoLivro(livro.id);
  const cor = corDoLivro(livro.id);
  const deTodos = daEscola(livro);
  return (
    <article>
      <Link href={deTodos ? "/biblioteca#livros" : "/biblioteca/meus"} className="text-sm text-cinza hover:text-pergaminho">← {deTodos ? `Biblioteca · ${nomeEstante(livro.estante ?? "")}` : "Meus livros"}</Link>
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end">
        <div data-capa="ficha" className="relative aspect-[5/7] w-40 shrink-0 overflow-hidden rounded-[2px_4px_4px_2px] shadow-[8px_10px_18px_rgb(0_0_0/.6)] ring-1 ring-black/40">
          <CapaDesenhada titulo={livro.titulo} autor={livro.autor} cor={cor} />
        </div>
        <div className="min-w-0">
          <h1 className="font-titulo text-[1.8rem] leading-tight wrap-anywhere text-ouro">{livro.titulo}</h1>
          {livro.autor && <p className="mt-1 font-leitura text-xl text-pergaminho">{livro.autor}</p>}
          <p className="mt-1 text-cinza">{[IDIOMAS[livro.idioma], tempo(livro.palavras)].filter(Boolean).join(", ")}</p>
          <div className="mt-6"><ContinuarLeitura obra={obra} total={livro.sumario.length} livro={{ titulo: livro.titulo, autor: livro.autor, cor }} /></div>
        </div>
      </div>
      <p className="mt-6 text-sm text-pergaminho/90">
        {deTodos ? "Livro da Biblioteca da Escola." : "Só você vê este livro."}
        {livro.origem === "acervo" && (
          <> Domínio público, <a href={`https://www.gutenberg.org/ebooks/${livro.origem_id}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-ouro">do Projeto Gutenberg</a>.</>
        )}
      </p>
      {(!deTodos || admin) && <CuidarDoLivro id={livro.id} titulo={livro.titulo} autor={livro.autor} estante={livro.estante ?? undefined} />}
      {!deTodos && admin && <DarAEscola id={livro.id} livre={livro.origem === "acervo"} />}
      <section className="mt-9">
        <h2 className="mb-3 font-titulo text-[1.15rem] text-ouro">Sumário</h2>
        <ol className="space-y-1">
          {livro.sumario.map((c, i) => (
            <li key={i}>
              <Link href={`/biblioteca/textos/${obra}/${i + 1}`} prefetch={false} className="flex gap-3 py-1.5 font-leitura text-lg text-pergaminho hover:text-ouro">
                <span className="w-7 shrink-0 text-right font-titulo text-sm text-bronze">{i + 1}</span>
                <span className="min-w-0 wrap-anywhere">{c}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}
