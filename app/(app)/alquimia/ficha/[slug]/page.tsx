import Link from "next/link";
import { notFound } from "next/navigation";
import { Markdown } from "@/components/biblioteca/Markdown";
import { exigirAlquimia } from "@/lib/alquimia/acesso";
import { lerFicha } from "@/lib/alquimia/fichas";

export const metadata = { title: "Ficha · Alquimia" };

export default async function PaginaFicha({ params }: PageProps<"/alquimia/ficha/[slug]">) {
  const { slug } = await params;
  const f = lerFicha(slug);
  if (!f) notFound();
  await exigirAlquimia(f.sala);
  const ref = (x: (typeof f.fontes)[number]) => `${x.autor}. ${x.obra} (${x.ano})${x.pagina ? `, ${x.pagina}` : ""}.`;
  return (
    <article>
      <Link href={`/alquimia/${f.sala}`} className="text-sm text-cinza hover:text-pergaminho">← Sala {f.sala.toUpperCase()}</Link>
      <h1 className="mt-3 font-titulo text-[2rem] tracking-[0.03em] text-ouro">{f.titulo}</h1>
      {f.cientifico && <p className="font-leitura text-xl text-pergaminho/75 italic">{f.cientifico}{f.familia ? ` · ${f.familia}` : ""}</p>}
      {f.nomes?.length ? <p className="text-sm text-cinza">Também chamada: {f.nomes.join(", ")}</p> : null}
      <p className="mt-3 mb-6 font-leitura text-lg text-pergaminho/85">{f.resumo}</p>

      {f.sala === "a" && (
        <dl className="mb-8 grid gap-4 border border-bronze/30 p-5 sm:grid-cols-2">
          {f.tradicao && <div><dt className="font-titulo text-xs tracking-[0.18em] text-brasa">TRADIÇÃO</dt><dd className="text-pergaminho/90">{f.tradicao}</dd></div>}
          {f.intencao && <div><dt className="font-titulo text-xs tracking-[0.18em] text-brasa">INTENÇÃO</dt><dd className="text-pergaminho/90">{f.intencao}</dd></div>}
          {f.diluicao && <div><dt className="font-titulo text-xs tracking-[0.18em] text-brasa">DILUIÇÃO</dt><dd className="text-pergaminho/90">{f.diluicao}</dd></div>}
          {f.contraindicacoes?.length ? (
            <div className="sm:col-span-2">
              <dt className="font-titulo text-xs tracking-[0.18em] text-brasa">CONTRAINDICAÇÕES</dt>
              <dd>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-pergaminho/90 marker:text-brasa">
                  {f.contraindicacoes.map((c) => <li key={c}>{c}</li>)}
                </ul>
              </dd>
            </div>
          ) : null}
        </dl>
      )}
      {f.sala === "b" && f.aviso_brasil && (
        <aside className="mb-8 border-l-2 border-brasa bg-sangue/15 px-5 py-4">
          <p className="font-titulo text-xs tracking-[0.18em] text-brasa">AVISO LEGAL · BRASIL</p>
          <p className="mt-1 text-pergaminho/90">{f.aviso_brasil}</p>
          {f.aviso_outros && <p className="mt-2 text-sm text-cinza">{f.aviso_outros}</p>}
        </aside>
      )}

      <Markdown>{f.corpo}</Markdown>

      <section className="mt-10 border-t border-bronze/30 pt-6">
        <h2 className="mb-3 font-titulo text-[0.85rem] tracking-[0.2em] text-brasa">FONTES</h2>
        <ol className="list-decimal space-y-2 pl-5 text-[0.98rem] text-pergaminho/85 marker:text-bronze">
          {f.fontes.map((x, i) => (
            <li key={i}>{x.link ? <a href={x.link} target="_blank" rel="noopener noreferrer" className="text-ouro hover:underline">{ref(x)}</a> : ref(x)}</li>
          ))}
        </ol>
      </section>
    </article>
  );
}
