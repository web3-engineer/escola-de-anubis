import { Olho } from "@/components/oraculo/Olho";

/** Aparece no mesmo instante do toque, enquanto a página é buscada. */
export function Abrindo() {
  return (
    <div data-carregando role="status" className="abrindo">
      <Olho />
      <span>Abrindo…</span>
    </div>
  );
}
