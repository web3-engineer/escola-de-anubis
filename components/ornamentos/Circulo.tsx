/**
 * O círculo dourado fino que emoldura tudo: anel duplo com marcas de grau.
 * `desenhar` faz o traço se desenhar uma vez (o momento do rito).
 */
export function Circulo({
  className = "",
  desenhar = false,
  marcas = true,
}: {
  className?: string;
  desenhar?: boolean;
  marcas?: boolean;
}) {
  const r = 196;
  // Arredonda para o HTML do servidor e o do navegador coincidirem (o último dígito da trigonometria difere entre eles).
  const c3 = (n: number) => Math.round(n * 1000) / 1000;
  const comp = Math.ceil(2 * Math.PI * r);
  const ticks = marcas
    ? Array.from({ length: 72 }, (_, i) => {
        const a = (i * 5 * Math.PI) / 180;
        const longo = i % 6 === 0;
        const r1 = 186;
        const r2 = longo ? 178 : 182;
        return (
          <line
            key={i}
            x1={c3(200 + r1 * Math.cos(a))}
            y1={c3(200 + r1 * Math.sin(a))}
            x2={c3(200 + r2 * Math.cos(a))}
            y2={c3(200 + r2 * Math.sin(a))}
            stroke="currentColor"
            strokeWidth={longo ? 0.9 : 0.5}
            opacity={longo ? 0.8 : 0.45}
          />
        );
      })
    : null;
  return (
    <svg viewBox="0 0 400 400" aria-hidden className={className}>
      <circle
        cx="200"
        cy="200"
        r={r}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.1"
        className={desenhar ? "traco-rito" : undefined}
        style={desenhar ? ({ "--comp": comp } as React.CSSProperties) : undefined}
        transform="rotate(-90 200 200)"
      />
      <circle cx="200" cy="200" r="190" fill="none" stroke="currentColor" strokeWidth="0.4" opacity="0.5" className={desenhar ? "surgir" : undefined} style={desenhar ? { animationDelay: "1.4s" } : undefined} />
      {ticks && <g className={desenhar ? "surgir" : undefined} style={desenhar ? { animationDelay: "1.8s" } : undefined}>{ticks}</g>}
    </svg>
  );
}
