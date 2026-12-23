"use client";

import { TarefaItem } from "@/components/caminho/TarefaItem";
import type { Onde } from "@/lib/caminho/portas";
import { marcarEtapa } from "@/lib/estudos/acoes";
import type { Livro } from "@/lib/estudos/etapas";

export function EtapaItem({ estudo, etapa, texto, onde, livro, feita }: { estudo: string; etapa: string; texto: string; onde: Onde | null; livro?: Livro; feita: boolean }) {
  return <TarefaItem texto={texto} onde={onde} livro={livro} feita={feita} marcar={(f) => marcarEtapa(estudo, etapa, f)} />;
}
