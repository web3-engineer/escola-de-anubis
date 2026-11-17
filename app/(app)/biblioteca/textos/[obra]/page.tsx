import Link from "next/link";
import { notFound } from "next/navigation";
import { Leitor } from "@/components/biblioteca/Leitor";
import { lerTexto } from "@/lib/biblioteca/carregar";

export async function generateMetadata({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  return { title: lerTexto(obra)?.titulo ?? "Texto" };
}

export default async function TextoFonte({ params }: PageProps<"/biblioteca/textos/[obra]">) {
  const { obra } = await params;
  const t = lerTexto(obra);
  if (!t) notFound();
  return (
    <article>
      <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca</Link>
      <h1 className="mt-3 font-titulo text-[2rem] tracking-[0.03em] text-ouro">{t.titulo}</h1>
      <p className="mt-1 text-cinza">
        {t.autor}, {t.ano}
        {t.tradutor ? ` · tradução inglesa de ${t.tradutor}` : ""}
        {t.fonte && (
          <>
            {" · "}
            <a href={t.fonte} target="_blank" rel="noopener noreferrer" className="underline-offset-4 hover:text-pergaminho hover:underline">fonte do original</a>
          </>
        )}
      </p>
      {t.nota && <p className="mt-3 border-l-2 border-bronze/50 pl-3 text-sm text-pergaminho/70">{t.nota}</p>}
      <Leitor capitulos={t.capitulos} />
    </article>
  );
}
