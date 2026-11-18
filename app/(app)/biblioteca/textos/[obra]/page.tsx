import Link from "next/link";
import { notFound } from "next/navigation";
import { ContinuarLeitura } from "@/components/biblioteca/ContinuarLeitura";
import { IrParaAncora } from "@/components/biblioteca/IrParaAncora";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { nomeEstante } from "@/lib/biblioteca/estantes";

export async function generateMetadata({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  return { title: lerTexto(obra)?.titulo ?? "Livro" };
}

/** Ficha do livro: quem escreveu, de que edição, por que está aqui, e o sumário. */
export default async function Ficha({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  const t = lerTexto(obra);
  if (!t) notFound();
  const mapa = Object.fromEntries(t.capitulos.flatMap((c) => c.secoes.map((s) => [s.ancora, c.n])));
  return (
    <article>
      <IrParaAncora obra={obra} mapa={mapa} />
      <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca · {nomeEstante(t.estante)}</Link>
      <h1 className="mt-3 font-titulo text-[2rem] leading-tight tracking-[0.03em] text-ouro">{t.titulo}</h1>
      <p className="mt-1 text-cinza">
        {t.autor}, {t.ano}
        {t.tradutor ? ` · tradução inglesa de ${t.tradutor}` : ""}
        {t.paginasAprox ? ` · cerca de ${t.paginasAprox} páginas` : ""}
      </p>
      {t.imagem && (
        // eslint-disable-next-line @next/next/no-img-element -- prancha estática do próprio app
        <img src={t.imagem} alt={`Prancha de ${t.titulo}`} className="mt-6 w-full border border-bronze/40 bg-carvao/60" loading="lazy" />
      )}
      {t.resumo && <p className="mt-5 font-leitura text-xl leading-relaxed text-pergaminho/95 italic">{t.resumo}</p>}
      {t.avisoEditorial && <p className="mt-5 border-l-2 border-brasa/70 pl-3 text-[0.95rem] text-pergaminho/95">{t.avisoEditorial}</p>}
      <p className="mt-5 border-l-2 border-bronze/50 pl-3 text-sm text-pergaminho/95">
        {t.nota ?? "Original em domínio público. Tradução da Escola (feita com IA e revisada), não oficial."}
        {t.edicao ? ` Edição usada: ${t.edicao}.` : ""}
        {t.fonte && (
          <>
            {" "}
            <a href={t.fonte} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-pergaminho">Fonte do original</a>.
          </>
        )}
      </p>
      <ContinuarLeitura obra={obra} total={t.capitulos.length} />
      <section className="mt-9">
        <h2 className="mb-3 font-titulo text-[0.85rem] tracking-[0.2em] text-brasa">SUMÁRIO</h2>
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
    </article>
  );
}
