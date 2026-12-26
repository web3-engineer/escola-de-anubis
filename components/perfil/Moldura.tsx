import type { ReactNode } from "react";
import { GLIFOS, OLHO_DE_HORUS } from "@/lib/rito/glifos";

const ANKH = GLIFOS.find((g) => g.nome === "ankh")!.d;
const r2 = (n: number) => Math.round(n * 100) / 100;
/** Uma folha apontando para cima, com o talo em 0,0. */
const FOLHA = "M0 1C4.2 -3 4.6 -9.5 0 -15C-4.6 -9.5 -4.2 -3 0 1Z";

/** Um ramo que sobe pelo lado direito do círculo, do pé (perto do ankh) até quase o alto; as folhas diminuem na ponta. */
const RAMO = Array.from({ length: 11 }, (_, i) => {
  const parte = i / 10, a = ((66 - parte * 98) * Math.PI) / 180, raio = 92;
  const rumo = (a * 180) / Math.PI; // a tangente que sobe, medida a partir do "para cima"
  const e = 1.02 - parte * 0.42;
  return { x: r2(Math.cos(a) * raio), y: r2(Math.sin(a) * raio), fora: r2(rumo + 34), dentro: r2(rumo - 20), e: r2(e), brilho: r2(0.72 + parte * 0.28) };
});
const TALO = `M${r2(Math.cos((74 * Math.PI) / 180) * 92)} ${r2(Math.sin((74 * Math.PI) / 180) * 92)}A92 92 0 0 0 ${r2(Math.cos((-36 * Math.PI) / 180) * 92)} ${r2(Math.sin((-36 * Math.PI) / 180) * 92)}`;

function Ramo() {
  return (
    <g>
      <path d={TALO} fill="none" stroke="url(#ouro-perfil)" strokeWidth="1.1" />
      {RAMO.map((f, i) => (
        <g key={i} transform={`translate(${f.x} ${f.y})`} fill="url(#ouro-perfil)" opacity={f.brilho}>
          <path d={FOLHA} transform={`rotate(${f.fora}) scale(${f.e})`} />
          <path d={FOLHA} transform={`rotate(${f.dentro}) scale(${r2(f.e * 0.82)})`} />
        </g>
      ))}
    </g>
  );
}

/** A foto do perfil entre dois aros de ouro, com os louros dos lados e o ankh no pé. */
export function Moldura({ children, ornamentada = true }: { children: ReactNode; ornamentada?: boolean }) {
  return (
    <div className="moldura" data-ornamentada={ornamentada}>
      {ornamentada && <svg viewBox="-110 -106 220 220" aria-hidden>
        <defs>
          <linearGradient id="ouro-perfil" gradientUnits="userSpaceOnUse" x1="-80" y1="-100" x2="80" y2="110">
            <stop offset="0" stopColor="#8a5a22" /><stop offset=".3" stopColor="#f3cf86" /><stop offset=".5" stopColor="#fff0c6" /><stop offset=".68" stopColor="#d79b45" /><stop offset="1" stopColor="#7d4b1c" />
          </linearGradient>
        </defs>
        <circle r="79.5" fill="none" stroke="url(#ouro-perfil)" strokeWidth="3.2" />
        <circle r="74" fill="none" stroke="url(#ouro-perfil)" strokeWidth="1.3" />
        <Ramo />
        <g transform="scale(-1 1)"><Ramo /></g>
        <g transform="translate(0 86)">
          <ellipse rx="15" ry="22" className="moldura-pe" />
          <path d={ANKH} transform="scale(.42)" fill="url(#ouro-perfil)" stroke="url(#ouro-perfil)" strokeWidth="5" />
        </g>
      </svg>}
      <div className="moldura-foto">{children}</div>
    </div>
  );
}

const RAIOS = Array.from({ length: 17 }, (_, i) => { const a = (-180 + i * 11.25) * (Math.PI / 180), longo = i % 2 === 0; return { x1: r2(Math.cos(a) * 41), y1: r2(Math.sin(a) * 30 - 8), x2: r2(Math.cos(a) * (longo ? 62 : 52)), y2: r2(Math.sin(a) * (longo ? 50 : 41) - 8) }; });
/** O Olho de Hórus com os raios, ao lado do nome. */
export const OlhoRaiado = ({ className = "" }: { className?: string }) => (
  <svg viewBox="-64 -60 128 108" aria-hidden className={className} fill="currentColor">
    <g stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity=".75">{RAIOS.map((l, i) => <line key={i} {...l} />)}</g>
    <path d={OLHO_DE_HORUS} transform="translate(0 6) scale(.74)" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

const RAMINHO = Array.from({ length: 5 }, (_, i) => { const a = ((58 - i * 27) * Math.PI) / 180; return { x: r2(Math.cos(a) * 20), y: r2(Math.sin(a) * 20), g: r2((a * 180) / Math.PI), e: r2(0.62 - i * 0.05) }; });
/** Um raminho de louro para abraçar um número. */
export const Louro = ({ lado }: { lado: "esquerdo" | "direito" }) => (
  <svg viewBox="6 -22 24 46" aria-hidden className="louro" style={lado === "esquerdo" ? { transform: "scaleX(-1)" } : undefined} fill="currentColor">
    {RAMINHO.map((f, i) => <g key={i} transform={`translate(${f.x} ${f.y})`}><path d={FOLHA} transform={`rotate(${r2(f.g + 36)}) scale(${f.e})`} /><path d={FOLHA} transform={`rotate(${r2(f.g - 26)}) scale(${r2(f.e * 0.85)})`} /></g>)}
  </svg>
);
