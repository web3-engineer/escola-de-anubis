/** A brincadeira das letras: cada letra é uma massa presa por uma mola ao próprio lugar. O dedo empurra e as ondas passam. */
export type Letra = { c: string; x: number; y: number; l: number; dx: number; dy: number; g: number; vx: number; vy: number; vg: number };
export type Onda = { x: number; y: number; t: number; forca: number };

export const VELOCIDADE = 330; // px/s
const DURA = 1.5; // s
const LARGURA = 46; // px: meia largura do anel
const RAIO = 78; // px: até onde o dedo empurra
const MOLA = 62;
const FREIO = 6.4;

export const letra = (c: string, x: number, y: number, l: number): Letra => ({ c, x, y, l, dx: 0, dy: 0, g: 0, vx: 0, vy: 0, vg: 0 });
export const ondaViva = (o: Onda, agora: number) => agora - o.t < DURA;

/** Um passo da física. `dedo` com força 0–1, ou null. Devolve se alguma letra ainda se mexe. */
export function passo(letras: Letra[], ondas: Onda[], dedo: { x: number; y: number; vx: number; vy: number; forca: number } | null, agora: number, dt: number): boolean {
  let mexe = false;
  for (const a of letras) {
    const cx = a.x + a.l / 2;
    let fx = -MOLA * a.dx - FREIO * a.vx;
    let fy = -MOLA * a.dy - FREIO * a.vy;
    let fg = -MOLA * a.g - FREIO * a.vg;
    for (const o of ondas) {
      const ox = cx - o.x;
      const oy = a.y - o.y;
      const d = Math.hypot(ox, oy) || 1;
      const idade = agora - o.t;
      const fase = (d - idade * VELOCIDADE) / LARGURA;
      if (fase > 2.4 || fase < -2.4) continue;
      const f = o.forca * 1500 * Math.exp(-fase * fase) * Math.max(0, 1 - idade / DURA);
      fx += (ox / d) * f * 0.55;
      fy += (oy / d) * f * 0.55 - f * 0.5 * Math.cos(fase * 1.6);
      fg += (ox / d) * f * 0.012;
    }
    if (dedo) {
      const ox = cx - dedo.x;
      const oy = a.y - dedo.y;
      const d = Math.hypot(ox, oy) || 1;
      if (d < RAIO) {
        const f = (1 - d / RAIO) ** 2 * dedo.forca;
        fx += (ox / d) * f * 2600 + dedo.vx * f * 1.6;
        fy += (oy / d) * f * 2600 + dedo.vy * f * 1.6;
        fg += (ox > 0 ? 1 : -1) * f * 34;
      }
    }
    a.vx += fx * dt;
    a.vy += fy * dt;
    a.vg += fg * dt;
    a.dx += a.vx * dt;
    a.dy += a.vy * dt;
    a.g += a.vg * dt;
    if (!mexe && (Math.abs(a.dx) + Math.abs(a.dy) > 0.12 || Math.abs(a.vx) + Math.abs(a.vy) > 3 || Math.abs(a.g) > 0.004)) mexe = true;
  }
  return mexe;
}

/**
 * A vontade de brincar: cresce com o dedo na página e some em poucos segundos. Ler e rolar não acende as ondas;
 * quem fica tocando, ou passeia de lado, acende.
 */
export const ACENDE = 1;
export const vontade = {
  toque: 0.26,
  /** `dx`/`dy` em px deste movimento. De lado vale muito mais do que rolando. */
  arrasto: (dx: number, dy: number) => Math.min(0.12, Math.abs(dx) > Math.abs(dy) ? Math.abs(dx) / 160 : Math.abs(dy) / 2600),
  resta: (v: number, segundos: number) => v * Math.exp(-segundos / 2.6),
};
