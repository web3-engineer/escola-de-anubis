import { Ampulheta } from "./Ampulheta";

/** Aparece no mesmo instante do toque, enquanto a página é buscada: só uma ampulheta. */
export function Abrindo() {
  return (
    <div data-carregando role="status" className="abrindo">
      <Ampulheta />
      <span className="sr-only">Carregando</span>
    </div>
  );
}
