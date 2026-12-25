import Link from "next/link";
import { notFound } from "next/navigation";
import { ConviteAoRito } from "@/components/aberta/ConviteAoRito";
import { LembrarLivro } from "@/components/aberta/Marcas";
import { ControleLetra } from "@/components/biblioteca/ControleLetra";
import { CabecaDoLivro, SobreOLivro } from "@/components/biblioteca/FichaDoLivro";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { amostra } from "@/lib/biblioteca/amostra";
import { tituloCurto } from "@/lib/biblioteca/capa";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { LIVRO, previa } from "@/lib/compartilhar";
import { levarParaDentro } from "@/lib/sessao";

export async function generateMetadata({ params }: PageProps<"/livros/[obra]">) {
  const t = lerTexto((await params).obra);
  return t ? previa(LIVRO(t)) : { title: "Livro não encontrado" };
}

/** Um livro para quem recebeu o link: a ficha, o começo do texto e a porta para o resto. */
export default async function LivroAberto({ params }: PageProps<"/livros/[obra]">) {
  const { obra } = await params;
  const t = lerTexto(obra);
  if (!t) notFound();
  await levarParaDentro(`/biblioteca/textos/${obra}`);
  const a = amostra(t.capitulos);
  return (
    <article>
      <LembrarLivro obra={obra} />
      <Link href="/livros" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca da Escola</Link>
      <CabecaDoLivro t={t}>
        <div className="mt-6 flex flex-wrap items-start gap-3">
          <a href="#ler" className="inline-flex min-h-12 items-center border border-ouro/70 bg-sangue/35 px-6 font-titulo text-[0.95rem] tracking-[0.06em] text-ouro hover:bg-sangue/60">Começar a ler</a>
          <Compartilhar {...LIVRO(t)} />
        </div>
      </CabecaDoLivro>
      <SobreOLivro t={t} />
      <section id="ler" aria-label="O começo do livro" className="mt-12 scroll-mt-28">
        <div className="mb-3 flex justify-end"><ControleLetra /></div>
        <div className="pergaminho aberta-papel px-5 py-8 sm:px-10 sm:py-12">
          {a.capitulos.map((c) => (
            <section key={c.n} className="mt-10 first:mt-0">
              <h2 className="mb-5 font-titulo text-[1.4rem] leading-tight">{c.titulo}</h2>
              <div className="pergaminho-texto space-y-5 font-leitura">
                {c.secoes.map((s) => <p key={s.ancora} id={s.ancora} className={`whitespace-pre-line ${s.ancora.startsWith("nota-") ? "text-[0.85em] opacity-85" : ""}`}>{s.traducao}</p>)}
              </div>
            </section>
          ))}
        </div>
      </section>
      <ConviteAoRito titulo="O livro continua do lado de dentro" botao="Fazer o rito e continuar">{`${tituloCurto(t.titulo)} tem ${t.capitulos.length} capítulos. O rito de entrada abre todos, e no fim dele você volta direto para este livro.`}</ConviteAoRito>
    </article>
  );
}
