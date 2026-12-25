import Link from "next/link";
import { buscarNoAcervo } from "@/lib/acervo/indice";
import { IDIOMAS, TEMAS } from "@/lib/acervo/temas";
import { obraDoLivro, type LivroPessoal } from "@/lib/livros/tipos";
import { BuscaAcervo } from "./BuscaAcervo";
import { ListaAcervo } from "./ListaAcervo";

/** A procura no Projeto Gutenberg. `raiz` é a página onde ela está; `escola`, se o livro vai para a Biblioteca de todos. */
export async function AcervoLivre({ sp, raiz, jaTem, escola = false }: { sp: Record<string, string | string[] | undefined>; raiz: string; /** Os livros que já estão na estante, para não oferecer de novo. */ jaTem: LivroPessoal[]; escola?: boolean }) {
  const um = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 120) : "");
  const q = um(sp.q).trim();
  const tema = TEMAS.find((t) => t.slug === um(sp.tema));
  const idioma = um(sp.idioma) in IDIOMAS ? um(sp.idioma) : "";
  const achados = await buscarNoAcervo({ q, tema: tema?.padrao, idioma: idioma || undefined });
  const procurou = q !== "" || Boolean(tema);
  const porOrigem = Object.fromEntries(jaTem.flatMap((l) => (l.origem_id ? [[l.origem_id, obraDoLivro(l.id)]] : [])));
  const chip = "border px-3.5 py-2 text-[0.95rem] transition-colors";
  return (
    <section id="acervo" className="scroll-mt-28 md:scroll-mt-20">
      <h2 className="font-titulo text-[1.4rem] text-ouro">Acervo livre</h2>
      <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Mais de 50 mil livros em domínio público, do Projeto Gutenberg. Escolha um e ele vai para a {escola ? "Biblioteca de todos" : "sua estante"}.</p>
      <BuscaAcervo key={`${q}|${idioma}`} raiz={raiz} q={q} idioma={idioma} tema={tema?.slug} />
      <ul className="mt-4 flex flex-wrap gap-2">
        {TEMAS.map((t) => {
          const este = t.slug === tema?.slug;
          const p = new URLSearchParams({ ...(q && { q }), ...(idioma && { idioma }), ...(!este && { tema: t.slug }) }).toString();
          return (
            <li key={t.slug}>
              <Link href={`${raiz}${p && `?${p}`}#acervo`} scroll={false} aria-current={este ? "true" : undefined} className={`${chip} inline-block ${este ? "border-ouro bg-ouro/15 text-ouro" : "border-bronze/45 text-pergaminho hover:border-ouro/70"}`}>{t.nome}</Link>
            </li>
          );
        })}
      </ul>
      {procurou && (
        <div id="resultado" className="mt-6 scroll-mt-28 md:scroll-mt-20" aria-live="polite">
          <p className="mb-3 text-sm text-cinza">
            {achados.total === 0 ? "Nenhum livro com isso. Tente outra palavra, ou outra língua." : achados.total > achados.livros.length ? `${achados.total.toLocaleString("pt-BR")} livros. Aqui estão os primeiros ${achados.livros.length}; escreva um título ou autor para chegar ao seu.` : `${achados.total} ${achados.total === 1 ? "livro" : "livros"}`}
          </p>
          {achados.livros.length > 0 && <ListaAcervo livros={achados.livros} naEstante={porOrigem} escola={escola} />}
        </div>
      )}
    </section>
  );
}
