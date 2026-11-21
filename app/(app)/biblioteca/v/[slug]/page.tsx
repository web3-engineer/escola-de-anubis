import Link from "next/link";
import { notFound } from "next/navigation";
import { CartaoVerbete } from "@/components/biblioteca/CartaoVerbete";
import { NotasSobreIsto } from "@/components/caderno/NotasSobreIsto";
import { Markdown } from "@/components/biblioteca/Markdown";
import { RegistrarVerbete } from "@/components/biblioteca/RegistrarVerbete";
import { SeloNatureza } from "@/components/biblioteca/SeloNatureza";
import { lerVerbete } from "@/lib/biblioteca/carregar";
import { nomeTradicao } from "@/lib/biblioteca/tradicoes";
import { notasSobreVerbete } from "@/lib/caderno/consultas";
import { exigirMembro } from "@/lib/sessao";

export async function generateMetadata({ params }: PageProps<"/biblioteca/v/[slug]">) {
  const { slug } = await params;
  return { title: lerVerbete(slug)?.titulo ?? "Verbete" };
}

export default async function Verbete({ params }: PageProps<"/biblioteca/v/[slug]">) {
  const { slug } = await params;
  const v = lerVerbete(slug);
  if (!v) notFound();
  const s = await exigirMembro();
  const notas = await notasSobreVerbete(s.supabase, s.user.id, v.slug);
  const relacionados = v.relacionados.map((r) => lerVerbete(r)).filter((x) => x !== null);
  return (
    <article>
      <RegistrarVerbete slug={v.slug} />
      <div className="flex flex-wrap items-start justify-between gap-3">
        <Link href={`/biblioteca/${v.tradicao}`} className="text-sm text-cinza hover:text-pergaminho">← {nomeTradicao(v.tradicao)}</Link>
        <SeloNatureza natureza={v.natureza} />
      </div>
      <h1 className="mt-3 font-titulo text-[2.1rem] leading-tight tracking-[0.03em] text-ouro">{v.titulo}</h1>
      <p className="mt-2 mb-8 font-leitura text-xl text-pergaminho/95 italic">{v.resumo}</p>
      <Markdown>{v.corpo}</Markdown>

      <section className="mt-10 border-t border-bronze/30 pt-6">
        <h2 className="mb-3 font-titulo text-[0.85rem] tracking-[0.2em] text-brasa">FONTES</h2>
        <ol className="list-decimal space-y-2 pl-5 text-[0.98rem] text-pergaminho/95 marker:text-bronze">
          {v.fontes.map((f, i) => {
            const ref = `${f.autor}. ${f.obra} (${f.ano})${f.pagina ? `, ${f.pagina}` : ""}.`;
            return (
              <li key={i}>
                {f.link ? (
                  f.link.startsWith("/") ? (
                    <Link href={f.link} className="text-ouro underline-offset-4 hover:underline">{ref}</Link>
                  ) : (
                    <a href={f.link} target="_blank" rel="noopener noreferrer" className="text-ouro underline-offset-4 hover:underline">{ref}</a>
                  )
                ) : (
                  ref
                )}
              </li>
            );
          })}
        </ol>
      </section>

      <NotasSobreIsto paginas={notas} />

      {relacionados.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 font-titulo text-[0.85rem] tracking-[0.2em] text-brasa">RELACIONADOS</h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {relacionados.map((r) => (
              <li key={r.slug}><CartaoVerbete v={r} /></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
