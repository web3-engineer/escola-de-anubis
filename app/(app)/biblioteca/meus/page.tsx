import Link from "next/link";
import { Estante } from "@/components/biblioteca/Estante";
import { BuscaAcervo } from "@/components/livros/BuscaAcervo";
import { ColocarLivro } from "@/components/livros/ColocarLivro";
import { ListaAcervo } from "@/components/livros/ListaAcervo";
import { buscarNoAcervo } from "@/lib/acervo/indice";
import { IDIOMAS, TEMAS } from "@/lib/acervo/temas";
import { meusLivros } from "@/lib/livros/obra";
import { naEstante, obraDoLivro } from "@/lib/livros/tipos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meus livros" };

export default async function MeusLivros({ searchParams }: PageProps<"/biblioteca/meus">) {
  const sp = await searchParams;
  const um = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 120) : "");
  const q = um(sp.q).trim();
  const tema = TEMAS.find((t) => t.slug === um(sp.tema));
  const idioma = um(sp.idioma) in IDIOMAS ? um(sp.idioma) : "";
  const s = await exigirMembro();
  const [meus, achados] = await Promise.all([meusLivros(s.supabase, s.user.id), buscarNoAcervo({ q, tema: tema?.padrao, idioma: idioma || undefined })]);
  const procurou = q !== "" || Boolean(tema);
  const porOrigem = Object.fromEntries(meus.flatMap((l) => (l.origem_id ? [[l.origem_id, obraDoLivro(l.id)]] : [])));
  const chip = "border px-3.5 py-2 text-[0.95rem] transition-colors";

  return (
    <div className="space-y-12">
      <header>
        <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca</Link>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Meus livros</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Leia, ouça e anote os seus livros aqui, como os da Escola.</p>
      </header>

      <section aria-label="Colocar um livro">
        <ColocarLivro />
        <p className="mt-3 text-sm text-cinza">Só você vê os livros que coloca aqui. Use os que são seus ou de domínio público.</p>
      </section>

      {meus.length > 0 && <Estante nome="Na sua estante" livros={meus.map(naEstante)} />}

      <section id="acervo" className="scroll-mt-28 md:scroll-mt-20">
        <h2 className="font-titulo text-[1.4rem] text-ouro">Acervo livre</h2>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Mais de 50 mil livros em domínio público, do Projeto Gutenberg. Escolha um e ele vai para a sua estante.</p>
        <BuscaAcervo key={`${q}|${idioma}`} q={q} idioma={idioma} tema={tema?.slug} />
        <ul className="mt-4 flex flex-wrap gap-2">
          {TEMAS.map((t) => {
            const este = t.slug === tema?.slug;
            const p = new URLSearchParams({ ...(q && { q }), ...(idioma && { idioma }), ...(!este && { tema: t.slug }) }).toString();
            return (
              <li key={t.slug}>
                <Link href={`/biblioteca/meus${p && `?${p}`}#acervo`} scroll={false} aria-current={este ? "true" : undefined} className={`${chip} inline-block ${este ? "border-ouro bg-ouro/15 text-ouro" : "border-bronze/45 text-pergaminho hover:border-ouro/70"}`}>{t.nome}</Link>
              </li>
            );
          })}
        </ul>
        {procurou && (
          <div id="resultado" className="mt-6 scroll-mt-28 md:scroll-mt-20" aria-live="polite">
            <p className="mb-3 text-sm text-cinza">
              {achados.total === 0 ? "Nenhum livro com isso. Tente outra palavra, ou outra língua." : achados.total > achados.livros.length ? `${achados.total.toLocaleString("pt-BR")} livros. Aqui estão os primeiros ${achados.livros.length}; escreva um título ou autor para chegar ao seu.` : `${achados.total} ${achados.total === 1 ? "livro" : "livros"}`}
            </p>
            {achados.livros.length > 0 && <ListaAcervo livros={achados.livros} naEstante={porOrigem} />}
          </div>
        )}
      </section>
    </div>
  );
}
