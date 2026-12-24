"use client";

import type { Ressonancia } from "@/lib/ressonancia/tipos";
import { Globo } from "./Globo";
import { useLeitura } from "./Leitura";

/** Só o globo, já com a leitura de agora: para as outras páginas. */
export function GloboVivo({ inicial, className }: { inicial: Ressonancia | null; className?: string }) {
  useLeitura(inicial);
  return <Globo className={className} />;
}
