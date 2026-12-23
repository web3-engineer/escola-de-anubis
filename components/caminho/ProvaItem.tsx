"use client";

import { marcarProva } from "@/lib/caminho/acoes";
import type { Prova } from "@/lib/caminho/portas";
import { TarefaItem } from "./TarefaItem";

/** Uma prova da porta atual. */
export function ProvaItem({ prova, feita }: { prova: Prova; feita: boolean }) {
  return <TarefaItem texto={prova.texto} onde={prova.onde} feita={feita} marcar={(f) => marcarProva(prova.id, f)} />;
}
