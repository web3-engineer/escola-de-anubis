/** A bolinha de novidade de uma área. Some quando não há nada novo. */
export function Bolinha({ quantos = 0, className = "" }: { quantos?: number; className?: string }) {
  if (quantos <= 0) return null;
  return <span data-bolinha className={`bolinha ${className}`}><span className="sr-only">, {quantos} {quantos === 1 ? "novidade" : "novidades"}</span></span>;
}
