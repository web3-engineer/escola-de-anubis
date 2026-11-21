import Link from "next/link";
import type { VerbeteResumo } from "@/lib/biblioteca/carregar";
import { nomeTradicao } from "@/lib/biblioteca/tradicoes";
import { SeloNatureza } from "./SeloNatureza";

export function CartaoVerbete({ v, mostrarTradicao = true }: { v: VerbeteResumo; mostrarTradicao?: boolean }) {
  return (
    <Link href={`/biblioteca/v/${v.slug}`} className="block border border-bronze/30 bg-carvao/60 p-5 transition-colors hover:border-ouro/60">
      <p className="flex flex-wrap gap-x-3">
        {mostrarTradicao && <span className="font-titulo text-[0.72rem] tracking-[0.2em] text-brasa uppercase">{nomeTradicao(v.tradicao)}</span>}
        <SeloNatureza natureza={v.natureza} simples className="text-bronze" />
      </p>
      <p className="mt-1 font-titulo text-[1.15rem] text-ouro">{v.titulo}</p>
      <p className="mt-1.5 font-leitura text-[1.05rem] leading-snug text-pergaminho/95">{v.resumo}</p>
    </Link>
  );
}
