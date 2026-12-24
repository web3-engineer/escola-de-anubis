import Link from "next/link";
import { DateTime } from "luxon";
import { lugarDaNota } from "@/lib/caderno/organizar";
import { previaDaPagina } from "@/lib/caderno/previa";
import type { PaginaCaderno } from "@/lib/caderno/tipos";
import { IconeSeta } from "@/components/nav/icones";
import { AbrirNoCaderno } from "./AbrirNoCaderno";

export const dataDaPagina = (iso: string) => DateTime.fromISO(iso).setZone("America/Sao_Paulo").setLocale("pt-BR").toFormat("d 'de' LLL 'de' yyyy");

/** Uma nota para ler: dobrada mostra a data e o começo; tocada, abre inteira ali mesmo. */
export function NotaDobrada({ nota, aberta = false, irAoLugar = true }: { nota: PaginaCaderno; aberta?: boolean; irAoLugar?: boolean }) {
  const lugar = lugarDaNota(nota.contexto);
  return (
    <details open={aberta} className="nota-dobrada group">
      <summary>
        <span className="min-w-0 flex-1">
          <span className="block text-sm text-cinza">{[dataDaPagina(nota.criado_em), lugar].filter(Boolean).join(", ")}</span>
          <span className="block truncate font-leitura text-[1.1rem] text-pergaminho group-open:hidden">{previaDaPagina(nota.texto)}</span>
        </span>
        <span aria-hidden className="shrink-0 rotate-90 text-ouro transition-transform group-open:-rotate-90"><IconeSeta /></span>
      </summary>
      <div className="nota-corpo">
        <p className="font-leitura text-[1.15rem] leading-relaxed wrap-anywhere whitespace-pre-line text-pergaminho">{nota.texto}</p>
        <div className="mt-2 flex flex-wrap gap-x-5 text-[0.95rem] text-ouro">
          <AbrirNoCaderno id={nota.id} className="w-auto! py-2 underline-offset-4 hover:underline">Continuar escrevendo</AbrirNoCaderno>
          {irAoLugar && nota.contexto && <Link href={nota.contexto.href} className="py-2 underline-offset-4 hover:underline">{nota.contexto.tipo === "carta" ? "Ver a carta" : "Ir à página"}</Link>}
        </div>
      </div>
    </details>
  );
}
