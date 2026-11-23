import Link from "next/link";
import { notFound } from "next/navigation";
import { CapituloLivro } from "@/components/biblioteca/CapituloLivro";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { lerTexto } from "@/lib/biblioteca/carregar";
import { notasSobreObra } from "@/lib/caderno/consultas";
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
  if (!r) notFound();
  const { t, c } = r;
  const s = await exigirMembro();
  const notas = await notasSobreObra(s.supabase, s.user.id, t.obra, c.n);
  const base = `/biblioteca/textos/${t.obra}`;
  return (
    // Folga extra embaixo: a BarraVoz é fixa e cobriria a navegação do fim do capítulo.
    <article className="pb-8 md:pb-12">
      <Link href={base} className="text-sm text-cinza hover:text-pergaminho">← {t.titulo}</Link>
      <h1 className="mt-3 font-titulo text-[1.6rem] leading-tight tracking-[0.03em] text-ouro">{c.titulo}</h1>
      <CapituloLivro obra={t.obra} cap={c.n} secoes={c.secoes} proximoCapitulo={c.n < t.capitulos.length ? `${base}/${c.n + 1}` : undefined} />
      <nav className="mt-12 flex items-center justify-between gap-4 border-t border-bronze/30 pt-6 font-titulo text-sm tracking-[0.08em]">
        {c.n > 1 ? <Link href={`${base}/${c.n - 1}`} className="text-pergaminho hover:text-ouro">← Capítulo anterior</Link> : <span />}
        <Link href={base} className="text-cinza hover:text-pergaminho">Sumário</Link>
        {c.n < t.capitulos.length ? <Link href={`${base}/${c.n + 1}`} className="text-pergaminho hover:text-ouro">Próximo capítulo →</Link> : <span />}
      </nav>
      <NotasSobreIsto paginas={notas} />
    </article>
  );
}
