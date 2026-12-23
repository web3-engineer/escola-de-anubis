import type { Cores } from "./cena";
import { OLHO_DE_HORUS } from "./glifos";

/** O Olho de Hórus no centro da roda: `brilho` (0 a 1) o acende, `desfeito` (0 a 1) o leva embora em pó de ouro. */
export type Olho = { alfa: number; brilho: number; desfeito: number };

type Grao = { x: number; y: number; parte: number; dx: number; dy: number; tam: number; claro: boolean };

const limitar = (v: number) => Math.max(0, Math.min(1, v));
/** Quanto do tempo cada grão leva voando; o resto é a espera até a borda chegar nele. */
const VOO = 0.52;

let forma: Path2D | undefined;
let graos: Grao[] | undefined;

/** Grãos espalhados por dentro do desenho do Olho. O pó sai para fora, mais para os lados: é onde o cartão vai nascer. */
function criarGraos(olho: Path2D): Grao[] {
  const c = document.createElement("canvas").getContext("2d");
  if (!c) return [];
  const lista: Grao[] = [];
  for (let y = -50; y <= 50; y += 1.5)
    for (let x = -50; x <= 50; x += 1.5) {
      const gx = x + Math.random() * 1.5;
      const gy = y + Math.random() * 1.5;
      if (!c.isPointInPath(olho, gx, gy)) continue;
      const rumo = Math.atan2(gy, gx) + (Math.random() - 0.5) * 1.6;
      const longe = 18 + Math.random() ** 2 * 110;
      lista.push({ x: gx, y: gy, parte: ((gx + 50) / 100) * (1 - VOO), dx: Math.cos(rumo) * longe * 1.2, dy: Math.sin(rumo) * longe * 0.9 - 14, tam: 0.8 + Math.random() * 1.5, claro: Math.random() < 0.35 });
    }
  return lista;
}

/** Desenha o Olho centrado na origem; `k` é o tamanho de uma unidade do traçado em pixels. */
export function desenharOlho(c: CanvasRenderingContext2D, k: number, cores: Cores, o: Olho) {
  if (o.alfa <= 0 || o.desfeito >= 1) return;
  forma ??= new Path2D(OLHO_DE_HORUS);
  const cresce = 1 + 0.5 * o.brilho;
  const u = k * cresce;
  c.scale(u, u);

  // O clarão em volta: respira com o brilho e se abre quando o Olho se desfaz.
  const clarao = o.brilho * (1 - o.desfeito) ** 1.5;
  if (clarao > 0) {
    const raio = 95 + 45 * o.desfeito;
    const g = c.createRadialGradient(0, 0, 0, 0, 0, raio);
    g.addColorStop(0, `${cores.luz}8c`);
    g.addColorStop(0.45, `${cores.luz}33`);
    g.addColorStop(1, `${cores.luz}00`);
    c.globalAlpha = o.alfa * clarao;
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, raio, 0, Math.PI * 2);
    c.fill();
  }

  // O que ainda está inteiro: tudo à direita da borda, que anda da esquerda para a direita, irregular.
  const borda = -50 + (o.desfeito / (1 - VOO)) * 100;
  if (borda < 52) {
    c.save();
    if (o.desfeito > 0) {
      c.beginPath();
      c.moveTo(70, -70);
      for (let i = 0; i <= 28; i++) c.lineTo(borda + Math.sin(i * 12.9) * 3.5, -70 + i * 5);
      c.lineTo(70, 70);
      c.clip();
    }
    c.globalAlpha = o.alfa;
    c.fillStyle = cores.ouro;
    c.fill(forma);
    if (o.brilho > 0) {
      c.globalAlpha = o.alfa * o.brilho;
      c.fillStyle = cores.brasa;
      c.shadowColor = cores.luz;
      c.shadowBlur = 34 * o.brilho;
      c.fill(forma);
      c.shadowBlur = 10 * o.brilho;
      c.fill(forma);
    }
    c.restore();
    // A luz que atravessa o Olho enquanto ele acende.
    if (o.brilho > 0 && o.brilho < 1) {
      const x = -80 + 160 * o.brilho;
      const faixa = c.createLinearGradient(x - 20, 0, x + 20, 0);
      faixa.addColorStop(0, "#ffffff00");
      faixa.addColorStop(0.5, "#ffffff");
      faixa.addColorStop(1, "#ffffff00");
      c.save();
      c.clip(forma);
      c.globalAlpha = o.alfa;
      c.fillStyle = faixa;
      c.fillRect(-60, -60, 120, 120);
      c.restore();
    }
  }

  if (o.desfeito === 0) return;
  graos ??= criarGraos(forma);
  for (const g of graos) {
    const v = limitar((o.desfeito - g.parte) / VOO);
    if (v === 0 || v === 1) continue;
    const solto = 1 - (1 - v) ** 2;
    const t = (g.tam * (1 - v * 0.5)) / u;
    c.globalAlpha = o.alfa * (1 - v) ** 1.3;
    c.fillStyle = g.claro ? cores.brasa : cores.luz;
    c.fillRect(g.x + g.dx * solto - t, g.y + g.dy * solto - t, t * 2, t * 2);
  }
}
