"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { lerProgresso } from "@/lib/biblioteca/preferencias";

/** "Continuar de onde parei": só aparece se o aparelho lembra de uma leitura desta obra. */
export function ContinuarLeitura({ obra, total }: { obra: string; total: number }) {
  const [p, setP] = useState<{ cap: number; ancora: string } | null>(null);
  useEffect(() => setP(lerProgresso(obra)), [obra]);
  if (!p || p.cap > total) return null;
  return (
    <Link href={`/biblioteca/textos/${obra}/${p.cap}#${p.ancora}`} className="mt-6 inline-flex items-center gap-2 border border-ouro/70 bg-sangue/35 px-6 py-2.5 font-titulo text-[0.9rem] tracking-[0.1em] text-ouro hover:bg-sangue/60">
      Continuar de onde parei · {p.ancora.replace("-", ":")}
    </Link>
  );
}
