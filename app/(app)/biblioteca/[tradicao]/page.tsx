import Link from "next/link";
import { notFound } from "next/navigation";
import { CartaoVerbete } from "@/components/biblioteca/CartaoVerbete";
import { listarVerbetes } from "@/lib/biblioteca/carregar";
import { TRADICOES } from "@/lib/biblioteca/tradicoes";

export async function generateMetadata({ params }: PageProps<"/biblioteca/[tradicao]">) {
  const { tradicao } = await params;
  return { title: TRADICOES.find((t) => t.slug === tradicao)?.nome ?? "Biblioteca" };
}

export default async function Tradicao({ params }: PageProps<"/biblioteca/[tradicao]">) {
  const { tradicao } = await params;
  const t = TRADICOES.find((x) => x.slug === tradicao);
  if (!t) notFound();
  const verbetes = listarVerbetes().filter((v) => v.tradicao === t.slug);
  return (
    <div>
      <Link href="/biblioteca" className="text-sm text-cinza hover:text-pergaminho">← Biblioteca</Link>
      <h1 className="mt-3 mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">{t.nome}</h1>
      {verbetes.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {verbetes.map((v) => (
            <li key={v.slug}><CartaoVerbete v={v} mostrarTradicao={false} /></li>
          ))}
        </ul>
      ) : (
        <p className="font-leitura text-lg text-cinza italic">Os verbetes desta tradição ainda estão sendo escritos.</p>
      )}
    </div>
  );
}
