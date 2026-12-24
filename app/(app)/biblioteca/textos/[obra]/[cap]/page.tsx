import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { CapituloLivro } from "@/components/biblioteca/CapituloLivro";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { EstudoDoLivro } from "@/components/estudos/EstudoDoLivro";
import { tituloCurto } from "@/lib/biblioteca/capa";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { notasSobreObra } from "@/lib/caderno/consultas";
import { acervo, estudosDaPessoa } from "@/lib/estudos/consultas";
import { etapasDoLivro } from "@/lib/estudos/trabalho";
import { exigirMembro } from "@/lib/sessao";

async function carregar(params: PageProps<"/biblioteca/textos/[obra]/[cap]">["params"]) {
  const { obra, cap } = await params;
  const t = lerTexto(obra);
  const n = Number(cap);
  if (!t || !Number.isInteger(n) || n < 1 || n > t.capitulos.length) return null;
  return { t, c: t.capitulos[n - 1]! };
}

export async function generateMetadata({ params }: PageProps<"/biblioteca/textos/[obra]/[cap]">) {
  const r = await carregar(params);
  return { title: r ? `${r.c.titulo} · ${r.t.titulo}` : "Capítulo" };
}

export default async function Capitulo({ params }: PageProps<"/biblioteca/textos/[obra]/[cap]">) {
  const r = await carregar(params);
  if (!r) {
    // Um lugar guardado no aparelho pode apontar para um capítulo que mudou: volta à ficha do livro.
    const { obra } = await params;
    if (lerTexto(obra)) redirect(`/biblioteca/textos/${obra}`);
    notFound();
  }
  const { t, c } = r;
  const s = await exigirMembro();
  const [notas, estudos] = await Promise.all([notasSobreObra(s.supabase, s.user.id, t.obra, c.n), estudosDaPessoa(s.supabase)]);
  const base = `/biblioteca/textos/${t.obra}`;
  return (
    // No celular, a leitura fica sozinha na tela: a barra de baixo sai (ver .leitura-livro em globals.css).
    <article className="leitura-livro md:pb-12">
      <h1 className="font-titulo text-[1.6rem] leading-tight tracking-[0.03em] text-ouro">{c.titulo}</h1>
      <CapituloLivro obra={t.obra} cap={c.n} secoes={c.secoes} livro={{ titulo: tituloCurto(t.titulo), href: base }} proximoCapitulo={c.n < t.capitulos.length ? `${base}/${c.n + 1}` : undefined} />
      <EstudoDoLivro etapas={etapasDoLivro(estudos, t.obra, acervo())} />
      <nav className="mt-10 flex items-center justify-between gap-4 border-t border-bronze/30 pt-6 font-titulo text-sm tracking-[0.08em]">
        {c.n > 1 ? <Link href={`${base}/${c.n - 1}`} className="text-pergaminho hover:text-ouro">← Capítulo anterior</Link> : <span />}
        <Link href={base} className="text-cinza hover:text-pergaminho">Sumário</Link>
        {c.n < t.capitulos.length ? <Link href={`${base}/${c.n + 1}`} className="text-pergaminho hover:text-ouro">Próximo capítulo →</Link> : <span />}
      </nav>
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}
