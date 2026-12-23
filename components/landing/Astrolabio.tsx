const C = 120;
const ponto = (r: number, grau: number) => {
  const a = (grau * Math.PI) / 180;
  return `${(C + r * Math.cos(a)).toFixed(1)} ${(C + r * Math.sin(a)).toFixed(1)}`;
};
const linhas = (n: number, de: number, ate: number) => Array.from({ length: n }, (_, i) => `M${ponto(de, (i * 360) / n)}L${ponto(ate, (i * 360) / n)}`).join("");
const ASTROS = [12, 38, 74, 101, 156, 188, 231, 262, 297, 340];
const ASPECTOS = [[0, 3], [3, 6], [6, 0], [1, 5], [2, 7], [4, 8], [7, 9]] as const;

/** Um mapa do céu como instrumento de latão: doze casas, dez astros e os aspectos entre eles. Decorativo. */
export function Astrolabio({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 240 240" aria-hidden className={`astrolabio ${className}`} fill="none" stroke="currentColor">
      <defs>
        <radialGradient id="astro-latao" cx="35%" cy="28%" r="85%">
          <stop offset="0" stopColor="#fff3cf" />
          <stop offset=".45" stopColor="#d9b264" />
          <stop offset="1" stopColor="#7c5a22" />
        </radialGradient>
      </defs>
      <circle cx={C} cy={C} r="103" stroke="url(#astro-latao)" strokeWidth="17" />
      <circle cx={C} cy={C} r="112" stroke="#4d3510" strokeOpacity=".5" strokeWidth=".8" />
      <circle cx={C} cy={C} r="94" stroke="#4d3510" strokeOpacity=".5" strokeWidth=".8" />
      <path d={linhas(72, 106, 111)} stroke="#3d2a0c" strokeWidth=".8" />
      <path d={linhas(12, 95, 111)} stroke="#3d2a0c" strokeWidth="1.8" />
      <g className="astrolabio-ceu">
        <path d={linhas(12, 30, 94)} strokeWidth=".7" opacity=".45" />
        <circle cx={C} cy={C} r="62" strokeWidth=".8" opacity=".6" />
        <path d={ASPECTOS.map(([a, b]) => `M${ponto(62, ASTROS[a]!)}L${ponto(62, ASTROS[b]!)}`).join("")} strokeWidth="1" opacity=".75" />
        {ASTROS.map((g, i) => {
          const [x, y] = ponto(78, g).split(" ");
          return <circle key={g} cx={x} cy={y} r={i === 0 ? 8 : 3.4 + (i % 3)} fill="url(#astro-latao)" stroke="none" />;
        })}
      </g>
      <circle cx={C} cy={C} r="9" fill="url(#astro-latao)" stroke="none" />
    </svg>
  );
}
