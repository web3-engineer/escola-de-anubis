import Link from "next/link";
import { IconeSeta } from "@/components/nav/icones";

/** Um estudo da Escola na lista: título, o que vem agora e quanto já foi. A bolinha acende enquanto o aviso não foi visto. */
export function CartaoEstudo({ id, titulo, proxima, feitas, total, novo = false }: { id: string; titulo: string; proxima: string | null; feitas: number; total: number; novo?: boolean }) {
  return (
    <Link href={`/caminho/estudo/${id}`} className="group flex items-center gap-3 rounded-xl border border-bronze/30 bg-noite/30 px-4 py-3.5 transition-colors hover:border-ouro/60">
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-titulo text-[1.02rem] leading-snug text-ouro">
          <span className="min-w-0 wrap-anywhere">{titulo}</span>
          {novo && <span className="bolinha shrink-0"><span className="sr-only">Novo</span></span>}
        </span>
        <span className="mt-0.5 block font-leitura text-[1.05rem] leading-snug text-pergaminho/90">{proxima ?? "Estudo concluído."}</span>
        <span className="mt-2 flex items-center gap-2 text-sm text-cinza">
          <span aria-hidden className="flex gap-1">{Array.from({ length: total }, (_, i) => <span key={i} className={`h-1 w-4 rounded-full ${i < feitas ? "bg-ouro" : "bg-bronze/35"}`} />)}</span>
          {feitas} de {total}
        </span>
      </span>
      <span className="shrink-0 text-ouro transition-transform group-hover:translate-x-0.5"><IconeSeta /></span>
    </Link>
  );
}
