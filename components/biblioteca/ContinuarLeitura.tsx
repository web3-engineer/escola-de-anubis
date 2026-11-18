"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { lerProgresso } from "@/lib/biblioteca/preferencias";

const semAssinatura = () => () => {};

/** "Continuar de onde parei": só aparece se o aparelho lembra de uma leitura desta obra. */
export function ContinuarLeitura({ obra, total }: { obra: string; total: number }) {
  // Texto (não objeto) como retrato, para o React comparar por valor.
  const retrato = useSyncExternalStore(semAssinatura, () => JSON.stringify(lerProgresso(obra)), () => "null");
  const p = JSON.parse(retrato) as { cap: number; ancora: string } | null;
  if (!p || p.cap > total) return null;
  return (
    <Link href={`/biblioteca/textos/${obra}/${p.cap}#${p.ancora}`} className="mt-6 inline-flex items-center gap-2 border border-ouro/70 bg-sangue/35 px-6 py-2.5 font-titulo text-[0.9rem] tracking-[0.1em] text-ouro hover:bg-sangue/60">
      Continuar de onde parei · {p.ancora.replace("-", ":")}
    </Link>
  );
}
