/**
 * A balança da Sala das Duas Verdades: o coração num prato, a pena de Maat no outro.
 * `graus` > 0 deixa o coração mais pesado (prato da esquerda baixo); 0 nivela.
 */
const CX = 120;
const CY = 38;
const BRACO = 82;

function ponta(lado: -1 | 1, graus: number) {
  const r = (graus * Math.PI) / 180;
  // O braço gira no sentido anti-horário: a ponta esquerda desce, a direita sobe.
  return { x: CX + lado * BRACO * Math.cos(r), y: CY - lado * BRACO * Math.sin(r) };
}

const transicao = "transition-transform duration-[1400ms] ease-(--ease-rito) motion-reduce:transition-none";

function Prato({ x, y, children }: { x: number; y: number; children: React.ReactNode }) {
  return (
    <g className={transicao} style={{ transform: `translate(${x}px, ${y}px)` }}>
      <path d="M0 0 L-20 44 M0 0 L20 44" stroke="currentColor" strokeWidth="0.9" opacity="0.7" />
      <path d="M-26 44 Q0 60 26 44 Z" fill="var(--color-carvao)" stroke="currentColor" strokeWidth="1.2" />
      <g transform="translate(0 36)">{children}</g>
    </g>
  );
}

export function Balanca({ graus, className = "" }: { graus: number; className?: string }) {
  const e = ponta(-1, graus);
  const d = ponta(1, graus);
  return (
    <svg viewBox="0 0 240 170" role="img" aria-label={graus > 0 ? "A balança pende para o lado do coração." : "A balança está nivelada: o coração pesa o mesmo que a pena."} className={`text-ouro ${className}`}>
      {/* coluna e base */}
      <path d="M120 40 V150" stroke="currentColor" strokeWidth="2" />
      <path d="M92 158 H148 L140 150 H100 Z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.2" />
      {/* braço */}
      <g className={transicao} style={{ transform: `rotate(${-graus}deg)`, transformOrigin: `${CX}px ${CY}px` }}>
        <path d={`M${CX - BRACO} ${CY} H${CX + BRACO}`} stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      </g>
      {/* fiel: o disco no alto da coluna */}
      <circle cx={CX} cy={CY - 10} r="6" fill="var(--color-sangue)" stroke="currentColor" strokeWidth="1.2" />
      <circle cx={CX} cy={CY} r="2.6" fill="currentColor" />

      <Prato x={e.x} y={e.y}>
        {/* coração (ib) */}
        <path d="M0 6 C-9 -1 -8 -9 -2.5 -8 C-1 -7.8 0 -6.6 0 -5.5 C0 -6.6 1 -7.8 2.5 -8 C8 -9 9 -1 0 6 Z" fill="var(--color-brasa)" stroke="currentColor" strokeWidth="0.8" />
      </Prato>
      <Prato x={d.x} y={d.y}>
        {/* pena de Maat */}
        <path d="M0 6 C-1.5 -2 -5 -12 1.5 -20 C4 -12 3.5 -3 0 6 Z" fill="currentColor" fillOpacity="0.85" />
        <path d="M0 6 C0.4 -4 1 -12 1.5 -20" stroke="var(--color-noite)" strokeWidth="0.6" fill="none" />
      </Prato>
    </svg>
  );
}
