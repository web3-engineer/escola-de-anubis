import Link from "next/link";
import { notFound } from "next/navigation";
import { ContinuarLeitura } from "@/components/biblioteca/ContinuarLeitura";
import { CabecaDoLivro, SobreOLivro } from "@/components/biblioteca/FichaDoLivro";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { LIVRO } from "@/lib/compartilhar";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { notasSobreObra } from "@/lib/caderno/consultas";
import { exigirMembro } from "@/lib/sessao";
import { IrParaAncora } from "@/components/biblioteca/IrParaAncora";
import { FichaDoMeuLivro } from "@/components/livros/FichaDoMeuLivro";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { lerObraDaPessoa } from "@/lib/livros/obra";
import { idDaObra } from "@/lib/livros/tipos";
import { nomeEstante } from "@/lib/biblioteca/estantes";

export async function generateMetadata({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  return { title: lerTexto(obra)?.titulo ?? "Livro" };
}

/** Ficha do livro: quem escreveu, de que edição, por que está aqui, e o sumário. */
export default async function Ficha({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  const s = await exigirMembro();
  if (idDaObra(obra)) {
    const [o, notas] = await Promise.all([lerObraDaPessoa(s.supabase, s.user.id, obra), notasSobreObra(s.supabase, s.user.id, obra)]);
    if (!o?.meu) notFound();
    return <FichaDoMeuLivro livro={o.meu} notas={notas} admin={s.perfil.papel === "admin"} />;
  }
  const t = lerTexto(obra);
  if (!t) notFound();
  const notas = await notasSobreObra(s.supabase, s.user.id, t.obra);
  const mapa = Object.fromEntries(t.capitulos.flatMap((c) => c.secoes.map((s) => [s.ancora, c.n])));
  return (
    <article>
      <IrParaAncora obra={obra} mapa={mapa} />
      <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca · {nomeEstante(t.estante)}</Link>
      <CabecaDoLivro t={t}>
        <div className="mt-5 flex flex-wrap items-start gap-3">
          <ContinuarLeitura obra={obra} total={t.capitulos.length} livro={{ titulo: t.titulo, autor: t.autor, capa: t.capa, cor: t.capaCor, capaTitulo: t.capaTitulo }} />
          <Compartilhar {...LIVRO(t)} />
        </div>
      </CabecaDoLivro>
      <SobreOLivro t={t} />
      <section className="mt-9">
        <h2 className="mb-3 font-titulo text-[1.15rem] text-ouro">Sumário</h2>
        <ol className="space-y-1">
          {t.capitulos.map((c) => (
            <li key={c.n}>
              <Link href={`/biblioteca/textos/${obra}/${c.n}`} className="flex gap-3 py-1.5 font-leitura text-lg text-pergaminho hover:text-ouro">
                <span className="w-7 shrink-0 text-right font-titulo text-sm text-bronze">{c.n}</span>
                <span>{c.titulo}</span>
              </Link>
            </li>
          ))}
        </ol>
      </section>
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}
