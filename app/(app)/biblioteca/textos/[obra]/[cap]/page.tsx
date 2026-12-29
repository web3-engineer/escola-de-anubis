import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { CapituloLivro } from "@/components/biblioteca/CapituloLivro";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { EstudoDoLivro } from "@/components/estudos/EstudoDoLivro";
import { Compartilhar } from "@/components/ui/Compartilhar";
import { LIVRO } from "@/lib/compartilhar";
import type { Capitulo as CapituloDoLivro } from "@/lib/biblioteca/carregar";
import { tituloCurto } from "@/lib/biblioteca/capa";
import { faixaDoCapitulo } from "@/lib/biblioteca/lugar";
import { notasSobreObra } from "@/lib/caderno/consultas";
import { acervo, estudosDaPessoa } from "@/lib/estudos/consultas";
import { etapasDoLivro } from "@/lib/estudos/trabalho";
import { lerObraDaPessoa } from "@/lib/livros/obra";
import { daEscola } from "@/lib/livros/tipos";
import { exigirMembro } from "@/lib/sessao";

/** O mesmo leitor serve aos livros da Escola e aos da própria pessoa. A conta e o livro são lidos uma vez por pedido. */
const carregar = cache(async (obra: string) => {
  const s = await exigirMembro();
  return { s, t: await lerObraDaPessoa(s.supabase, s.user.id, obra) };
});
const capituloDe = (t: { capitulos: CapituloDoLivro[] }, cap: string) => (/^\d{1,4}$/.test(cap) ? t.capitulos[Number(cap) - 1] : undefined);

export async function generateMetadata({ params }: PageProps<"/biblioteca/textos/[obra]/[cap]">) {
  const { obra, cap } = await params;
  const { t } = await carregar(obra);
  const c = t && capituloDe(t, cap);
  return { title: c ? `${c.titulo} · ${t.titulo}` : "Capítulo" };
}

export default async function Capitulo({ params }: PageProps<"/biblioteca/textos/[obra]/[cap]">) {
  const { obra, cap } = await params;
  const { s, t } = await carregar(obra);
  if (!t) notFound();
  const c = capituloDe(t, cap);
  // Um lugar guardado no aparelho pode apontar para um capítulo que mudou: volta à ficha do livro.
  if (!c) redirect(`/biblioteca/textos/${t.obra}`);
  const [notas, estudos] = await Promise.all([notasSobreObra(s.supabase, s.user.id, t.obra, c.n), !t.meu || daEscola(t.meu) ? Promise.all([estudosDaPessoa(s.supabase), acervo(s.supabase)]) : null]);
  const porTrecho: Record<string, number> = {};
  for (const n of notas) if (n.contexto?.ancora) porTrecho[n.contexto.ancora] = (porTrecho[n.contexto.ancora] ?? 0) + 1;
  const base = `/biblioteca/textos/${t.obra}`;
  return (
    // No celular, a leitura fica sozinha na tela: a barra de baixo sai (ver .leitura-livro em globals.css).
    <article className="leitura-livro md:pb-12">
      <h1 className="font-titulo text-[1.6rem] leading-tight tracking-[0.03em] text-ouro">{c.titulo}</h1>
      <CapituloLivro obra={t.obra} cap={c.n} secoes={c.secoes} idioma={t.idioma} notas={porTrecho} livro={{ titulo: tituloCurto(t.titulo), href: base }} faixa={faixaDoCapitulo(t.capitulos, c.n)} proximoCapitulo={c.n < t.capitulos.length ? `${base}/${c.n + 1}` : undefined} />
      {estudos && <EstudoDoLivro etapas={etapasDoLivro(estudos[0], t.obra, estudos[1])} />}
      <nav className="mt-10 flex items-center justify-between gap-4 border-t border-bronze/30 pt-6 font-titulo text-sm tracking-[0.08em]">
        {c.n > 1 ? <Link href={`${base}/${c.n - 1}`} className="text-pergaminho hover:text-ouro">← Capítulo anterior</Link> : <span />}
        <Link href={base} className="text-cinza hover:text-pergaminho">Sumário</Link>
        {c.n < t.capitulos.length ? <Link href={`${base}/${c.n + 1}`} className="text-pergaminho hover:text-ouro">Próximo capítulo →</Link> : <span />}
      </nav>
      {t.daEscola && <Compartilhar {...LIVRO(t.daEscola)} rotulo="Mandar este livro a alguém" className="mt-8 flex flex-col items-center" />}
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}
