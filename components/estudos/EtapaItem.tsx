"use client";

import { TarefaItem } from "@/components/caminho/TarefaItem";
import type { Onde } from "@/lib/caminho/portas";
import { marcarEtapa } from "@/lib/estudos/acoes";

export function EtapaItem({ estudo, etapa, texto, onde, feita }: { estudo: string; etapa: string; texto: string; onde: Onde | null; feita: boolean }) {
  return <TarefaItem texto={texto} onde={onde} feita={feita} marcar={(f) => marcarEtapa(estudo, etapa, f)} />;
}
