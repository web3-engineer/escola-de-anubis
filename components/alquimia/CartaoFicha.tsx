import Link from "next/link";
import type { Ficha } from "@/lib/alquimia/fichas";

export function CartaoFicha({ f }: { f: Ficha }) {
  return (
    <Link href={`/alquimia/ficha/${f.slug}`} className="block border border-bronze/30 bg-carvao/60 p-4 hover:border-ouro/60">
      <p className="font-titulo text-[1.05rem] text-ouro">{f.titulo}</p>
      {f.cientifico && <p className="font-leitura text-[0.98rem] text-pergaminho/95 italic">{f.cientifico}</p>}
      <p className="mt-1 font-leitura text-[1.02rem] text-pergaminho/95">{f.resumo}</p>
    </Link>
  );
}
