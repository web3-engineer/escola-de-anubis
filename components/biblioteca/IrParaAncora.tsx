"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { destinoDaAncora } from "@/lib/biblioteca/ancora";

/** Links antigos (/biblioteca/textos/<obra>#I-40) caem na ficha: leva ao capítulo que tem a âncora. */
export function IrParaAncora({ obra, mapa }: { obra: string; mapa: Record<string, number> }) {
  const router = useRouter();
  useEffect(() => {
    const destino = destinoDaAncora(obra, window.location.hash, mapa);
    if (destino) router.replace(destino);
  }, [obra, mapa, router]);
  return null;
}
