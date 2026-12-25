import { Rosto } from "@/components/oraculo/Rosto";

/** Aparece no mesmo instante do toque, enquanto a página é buscada. */
export function Abrindo() {
  return (
    <div data-carregando role="status" className="abrindo">
      <Rosto urgente />
      <span>Abrindo…</span>
    </div>
  );
}
