const PETALA = "M0 0C-30-34-34-92 0-138C34-92 30-34 0 0Z";
const NERVURA = "M0-12C-3-50-2-92 0-122";
/** As fileiras da flor, de trás para a frente: inclinação e tamanho de cada pétala. */
const FILEIRAS = [
  [[-14, 1.12], [14, 1.12], [-40, 1.08], [40, 1.08], [-66, 1], [66, 1]],
  [[0, 1.06], [-27, 1], [27, 1], [-54, 0.94], [54, 0.94], [-80, 0.86], [80, 0.86]],
  [[-13, 0.8], [13, 0.8], [-40, 0.76], [40, 0.76], [-67, 0.7], [67, 0.7]],
  [[0, 0.6], [-28, 0.56], [28, 0.56]],
] as const;

/** O lótus de ouro, que se abre de manhã sobre a água: quem acorda. O fio do caminho termina nele. */
export function Lotus({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 260" aria-hidden className={`lotus ${className}`}>
      <defs>
        {["#3f2709,#7d551c,#c08a35,#ecc676", "#4a2d0a,#8f6022,#d6a24a,#f6dc9b", "#5b360f,#a8752a,#e6b85f,#fff0c4", "#7d551c,#cf9a41,#f6dc9b,#fffbe6"].map((cores, f) => (
          <linearGradient key={cores} id={`lotus-${f}`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="-138">
            {cores.split(",").map((c, i) => <stop key={i} offset={[0, 0.35, 0.78, 1][i]} stopColor={c} />)}
          </linearGradient>
        ))}
        <radialGradient id="lotus-luz"><stop offset="0" stopColor="#fff6da" stopOpacity=".95" /><stop offset=".3" stopColor="var(--halo-sol)" stopOpacity=".55" /><stop offset="1" stopColor="var(--halo-sol)" stopOpacity="0" /></radialGradient>
      </defs>
      <circle className="lotus-luz" cx="160" cy="112" r="112" fill="url(#lotus-luz)" />
      {FILEIRAS.map((petalas, f) => (
        <g key={f} className="lotus-fileira" transform="translate(160 214)" stroke="#5a3b0c" strokeWidth=".9">
          {petalas.map(([g, e]) => (
            <g key={g} transform={`rotate(${g}) scale(${e})`}>
              <path d={PETALA} fill={`url(#lotus-${f})`} />
              <path d={NERVURA} fill="none" strokeOpacity=".35" />
            </g>
          ))}
        </g>
      ))}
      <path d="M96 214C120 238 200 238 224 214C206 224 114 224 96 214Z" fill="#8a5a1a" stroke="#5a3b0c" />
    </svg>
  );
}
