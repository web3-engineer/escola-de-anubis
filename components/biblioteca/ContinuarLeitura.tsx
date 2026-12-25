"use client";

import { useSyncExternalStore } from "react";
import { lerProgresso } from "@/lib/biblioteca/preferencias";
import type { CapaDeLivro } from "./AberturaLivro";
import { LinkLeitura } from "./LinkLeitura";

const semAssinatura = () => () => {};

/** O botão da ficha: abre o livro onde a pessoa parou neste aparelho, ou na primeira página. */
export function ContinuarLeitura({ obra, total, livro }: { obra: string; total: number; livro: CapaDeLivro }) {
  const cap = useSyncExternalStore(semAssinatura, () => lerProgresso(obra)?.cap ?? 0, () => 0);
  const parou = cap >= 1 && cap <= total;
  return (
    <LinkLeitura href={`/biblioteca/textos/${obra}`} livro={livro} className="inline-flex min-h-12 items-center gap-2 border border-ouro/70 bg-sangue/35 px-6 py-3 font-titulo text-[0.95rem] tracking-[0.06em] text-ouro hover:bg-sangue/60">
      {parou ? (total > 1 ? `Continuar no capítulo ${cap}` : "Continuar a leitura") : "Abrir o livro"}
    </LinkLeitura>
  );
}
