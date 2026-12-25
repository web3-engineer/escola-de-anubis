/** Uma Lua pequena na fase do ângulo (0 = nova, 180 = cheia), vista do Brasil. Uma das 30 de public/arte/lua/fases.webp. */
export function LuaPequena({ angulo, className = "", feito }: { angulo: number; className?: string; feito?: boolean }) {
  const n = Math.round((((angulo % 360) + 360) % 360) / 12) % 30;
  return <span aria-hidden data-feito={feito || undefined} className={`lua-pequena ${className}`} style={{ backgroundPosition: `${(n % 6) * 20}% ${Math.floor(n / 6) * 25}%` }} />;
}
