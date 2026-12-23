/** O losango que a pessoa toca para dizer que cumpriu. */
export function Losango({ marcada, rotulo, aoTocar }: { marcada: boolean; rotulo: string; aoTocar: () => void }) {
  return (
    <button type="button" role="checkbox" aria-checked={marcada} aria-label={`${marcada ? "Desmarcar" : "Marcar como cumprida"}: ${rotulo}`} onClick={aoTocar} className="-ml-2 flex h-10 w-10 shrink-0 items-center justify-center">
      <span aria-hidden className={`block h-4 w-4 rotate-45 border transition-colors duration-500 ${marcada ? "border-ouro bg-ouro shadow-[0_0_10px_rgb(201_164_92/0.6)]" : "border-bronze/70"}`} />
    </button>
  );
}
