import Link from "next/link";
import { notFound } from "next/navigation";
import Image from "next/image";
import { CapaDesenhada } from "@/components/biblioteca/CapaDesenhada";
import { ContinuarLeitura } from "@/components/biblioteca/ContinuarLeitura";
import { SeloNatureza } from "@/components/biblioteca/SeloNatureza";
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
  return { title: lerTexto(obra)?.titulo ?? "Meu livro" };
}

/** Ficha do livro: quem escreveu, de que edição, por que está aqui, e o sumário. */
export default async function Ficha({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  const s = await exigirMembro();
  if (idDaObra(obra)) {
    const [o, notas] = await Promise.all([lerObraDaPessoa(s.supabase, s.user.id, obra), notasSobreObra(s.supabase, s.user.id, obra)]);
    if (!o?.meu) notFound();
    return <FichaDoMeuLivro livro={o.meu} notas={notas} />;
  }
  const t = lerTexto(obra);
  if (!t) notFound();
  const notas = await notasSobreObra(s.supabase, s.user.id, t.obra);
  const mapa = Object.fromEntries(t.capitulos.flatMap((c) => c.secoes.map((s) => [s.ancora, c.n])));
  return (
    <article>
      <IrParaAncora obra={obra} mapa={mapa} />
      <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca · {nomeEstante(t.estante)}</Link>
      <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end">
        <figure className="shrink-0">
          <div data-capa="ficha" className="relative aspect-[5/7] w-40 overflow-hidden rounded-[2px_4px_4px_2px] shadow-[8px_10px_18px_rgb(0_0_0/.6)] ring-1 ring-black/40" style={{ background: t.capaCor ?? "#3a2a2a" }}>
            {t.capa ? (
              <>
                <Image src={t.capa} alt={`Capa de ${t.titulo}`} fill sizes="160px" priority className="object-cover" />
                {t.capaTitulo && (
                  <span className="absolute inset-0 block">
                    <CapaDesenhada titulo={t.titulo} cor={t.capaCor ?? "#3a2a2a"} sobreCapaReal />
                  </span>
                )}
              </>
            ) : (
              <CapaDesenhada titulo={t.titulo} autor={t.autor} cor={t.capaCor ?? "#3a2a2a"} />
            )}
          </div>
          <figcaption className="mt-2 max-w-40 text-[0.7rem] leading-snug text-cinza">
            {t.capa && t.capaFonte ? (
              <>
                Capa de edição antiga em domínio público,{" "}
                <a href={t.capaFonte} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-pergaminho">via Internet Archive</a>.
              </>
            ) : (
              "Capa desenhada pela Escola."
            )}
          </figcaption>
        </figure>
        <div>
          <h1 className="font-titulo text-[2rem] leading-tight tracking-[0.03em] text-ouro">{t.titulo}</h1>
          <p className="mt-1 text-cinza">
            {t.autor}, {t.ano}
            {t.tradutor ? ` · tradução inglesa de ${t.tradutor}` : ""}
            {t.paginasAprox ? ` · cerca de ${t.paginasAprox} páginas` : ""}
          </p>
          <SeloNatureza natureza={t.natureza} className="mt-3" />
          <ContinuarLeitura obra={obra} total={t.capitulos.length} livro={{ titulo: t.titulo, autor: t.autor, capa: t.capa, cor: t.capaCor, capaTitulo: t.capaTitulo }} />
        </div>
      </div>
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
