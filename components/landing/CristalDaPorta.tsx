import type { CSSProperties } from "react";

/** A cor e o número de pétalas de cada centro de luz, da raiz à coroa. A da coroa tem mil: aqui, uma coroa cheia. */
export const CENTROS = [
  { cor: "#e5483d", petalas: 4 },
  { cor: "#f28a34", petalas: 6 },
  { cor: "#f4c93f", petalas: 10 },
  { cor: "#4cc274", petalas: 12 },
  { cor: "#42aeea", petalas: 16 },
  { cor: "#5f6be6", petalas: 2 },
  { cor: "#b16cf0", petalas: 24 },
] as const;

export const corDaPorta = (i: number) => ({ "--cor": CENTROS[i]!.cor }) as CSSProperties;

/** As faces da pedra e quanto cada uma clareia (branco) ou escurece (preto) a cor. */
const FACES: [string, string, number][] = [
  ["0,-21 -12,-9 -4,-7", "white", 58], ["0,-21 -4,-7 5,-7", "white", 34], ["0,-21 5,-7 12,-9", "white", 8],
  ["-12,-9 -4,-7 -4,8 -12,9", "white", 30], ["-4,-7 5,-7 5,8 -4,8", "white", 10], ["5,-7 12,-9 12,9 5,8", "black", 26],
  ["-12,9 -4,8 0,21", "black", 8], ["-4,8 5,8 0,21", "black", 30], ["5,8 12,9 0,21", "black", 48],
];

/** Um cristal lapidado no meio da flor do seu centro de luz. */
export function CristalDaPorta({ porta, className = "" }: { porta: number; className?: string }) {
  const { petalas } = CENTROS[porta]!;
  const largura = Math.min(17, 104 / petalas);
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden className={`cristal-porta ${className}`} style={corDaPorta(porta)}>
      <g className="cristal-flor">
        {Array.from({ length: petalas }, (_, i) => (
          <path key={i} transform={`rotate(${(i * 360) / petalas + (petalas === 2 ? 90 : 0)})`} d={`M0-22C${-largura}-28 ${-largura}-39 0-47C${largura}-39 ${largura}-28 0-22Z`} />
        ))}
        <circle r="27" />
      </g>
      <g transform="scale(1.22)">
        {FACES.map(([pontos, com, quanto]) => <polygon key={pontos} points={pontos} style={{ fill: `color-mix(in srgb, var(--cor), ${com} ${quanto}%)` }} />)}
        <path d="M-8-9 0-17" className="cristal-brilho" />
      </g>
    </svg>
  );
}
