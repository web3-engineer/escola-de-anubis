import { inclinacao } from "@/lib/balanca/inclinacao";

const CX = 120;
const CY = 26;
const BRACO = 90;

/** A balança desenhada: o prato do coração (esquerda) desce conforme o que pesou. Decorativa; o texto fica ao lado. */
export function Prato({ pesos, className = "" }: { pesos: number; className?: string }) {
  const a = (inclinacao(pesos) * Math.PI) / 180;
  const dx = BRACO * Math.cos(a);
  const dy = BRACO * Math.sin(a);
  const esq = { x: CX - dx, y: CY + dy };
  const dir = { x: CX + dx, y: CY - dy };
  const prato = (p: { x: number; y: number }) => (
    <>
      <path d={`M${p.x} ${p.y} L${p.x - 18} ${p.y + 30} M${p.x} ${p.y} L${p.x + 18} ${p.y + 30}`} />
      <path d={`M${p.x - 24} ${p.y + 30} H${p.x + 24} Q${p.x + 20} ${p.y + 40} ${p.x} ${p.y + 40} Q${p.x - 20} ${p.y + 40} ${p.x - 24} ${p.y + 30}Z`} />
    </>
  );
  return (
    <svg aria-hidden="true" viewBox="0 0 240 110" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" className={`text-ouro ${className}`}>
      <path d={`M${CX} ${CY} V96 M${CX - 22} 98 H${CX + 22}`} />
      <circle cx={CX} cy={CY} r="3" />
      <path d={`M${esq.x} ${esq.y} L${dir.x} ${dir.y}`} />
      {prato(esq)}
      {prato(dir)}
      <path transform={`translate(${esq.x - 6} ${esq.y + 18})`} d="M6 12 C-6 4 -2 -4 6 1 C14 -4 18 4 6 12Z" className="fill-sangue/60" />
      <path transform={`translate(${dir.x - 3} ${dir.y + 4})`} d="M3 24 C-3 14 0 6 3 0 C6 6 9 14 3 24Z M3 2 V24" />
    </svg>
  );
}
