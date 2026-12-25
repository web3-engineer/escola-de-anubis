/**
 * Desenha a Lua da Escola: a face que se vê da Terra, com os mares e as crateras principais nos seus lugares, vista do
 * hemisfério sul (o sul em cima). Nenhuma foto: tudo é calculado aqui. Uso: node scripts/gerar-lua.mjs
 *
 * public/arte/lua/face.webp   três quadros em cinza, lado a lado: o brilho do chão e a inclinação do relevo em x e em y.
 *                             components/templo/LuaViva.tsx acende essa face com o Sol da fase.
 * public/arte/lua/fases.webp  30 luas pequenas, da nova à nova, em 6 colunas (components/templo/LuaPequena.tsx).
 */
import sharp from "sharp";

const N = 1280, FACE = 640, MINI = 144, COLUNAS = 6, FASES = 30;
const G = Math.PI / 180;
const limitar = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const suave = (a, b, v) => { const t = limitar((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let semente = 20261224;
const sorte = () => { semente = (semente * 1664525 + 1013904223) >>> 0; return semente / 4294967296; };

const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ (n >>> 13), 1103515245); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
const mist = (a, b, t) => a + (b - a) * t;
function ruido(x, y, z) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const f = (v) => v * v * (3 - 2 * v), [u, v, w] = [f(x - i), f(y - j), f(z - k)];
  const c = (a, b, d) => h3(i + a, j + b, k + d);
  return mist(mist(mist(c(0, 0, 0), c(1, 0, 0), u), mist(c(0, 1, 0), c(1, 1, 0), u), v), mist(mist(c(0, 0, 1), c(1, 0, 1), u), mist(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
const fbm = (x, y, z, o) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * ruido(x, y, z); t += a; a *= 0.52; x *= 2.03; y *= 2.03; z *= 2.03; } return s / t; };
const ponto = (lat, lon) => [Math.sin(lon * G) * Math.cos(lat * G), Math.sin(lat * G), Math.cos(lon * G) * Math.cos(lat * G)];

// [latitude, longitude leste, raio em graus, alongamento leste-oeste, escuro]
const MARES = [[33, -16, 18.5, 1, 1], [28, 18, 11.5, 1, 0.95], [8.5, 31, 13.5, 1.15, 1], [17, 59, 8, 1.2, 1], [-6, 51, 11, 0.85, 0.85], [-15, 35, 6, 1, 0.8], [-20, -16, 12, 1.05, 0.85], [-24, -39, 7, 1, 0.95], [20, -56, 17, 0.85, 0.95], [2, -48, 14, 1.1, 0.9], [40, -58, 11, 0.8, 0.75], [57, -8, 5, 5.2, 0.6], [58, 26, 4.2, 3.2, 0.5], [-10, -23, 8, 1.2, 0.85], [7, -31, 9, 1.3, 0.75], [13, 4, 5, 1.2, 0.75], [2, 1, 4, 1.4, 0.6], [1, 87, 4, 0.8, 0.5], [13, 86, 4, 0.8, 0.5]].map(([a, b, r, l, e]) => ({ a, b, r, l, e }));
// [latitude, longitude leste, raio em graus, raios claros]
const CONHECIDAS = [[-43.3, -11.4, 1.5, 1], [9.6, -20.1, 1.6, 0.62], [8.1, -38, 0.7, 0.5], [23.7, -47.4, 0.75, 0.6], [51.6, -9.4, 1.7, 0], [-58.4, -14.4, 3.8, 0], [-9.2, -1.8, 2.6, 0], [-13.4, -3.2, 1.8, 0], [-18.2, -1.9, 1.7, 0], [-11.4, 26.4, 1.7, 0], [-13.2, 24.1, 1.7, 0], [-18, 23.6, 1.7, 0], [-8.9, 61.1, 2.2, 0.12], [-25.1, 60.4, 3, 0], [-17.6, -40.1, 1.9, 0], [14.5, -11.3, 1, 0], [29.7, -4, 1.4, 0], [16.1, 46.8, 0.5, 0.45], [-61, -39, 2.4, 0], [-41, 14, 2.1, 0], [-41.8, 6, 2.4, 0], [-51, -7, 1.6, 0], [-33, 1, 3, 0], [-28, 1, 2.2, 0], [-22, 61.5, 1.3, 0.35], [-30, 5.8, 1.3, 0], [46.7, 44.4, 1.4, 0], [46.7, 39.1, 1.2, 0], [31.8, 29.9, 1.6, 0], [-5.5, 4.5, 2.4, 0], [-49.5, 0, 1.8, 0], [55.6, 15, 1.4, 0.1], [-70.6, -5.8, 1.9, 0], [-66, 16, 2.2, 0], [38, 55, 1.1, 0.12], [-46, 41, 2, 0], [-20.9, 57, 1, 0]];

const altura = new Float32Array(N * N), brilho = new Float32Array(N * N), tem = new Uint8Array(N * N), mar = new Float32Array(N * N);
// O sul em cima e o leste à esquerda: a mesma face, de ponta-cabeça para quem mora no norte.
const mundo = (x, y) => { const u = -(x + 0.5 - N / 2) / (N / 2), v = (y + 0.5 - N / 2) / (N / 2), q = u * u + v * v; return q >= 1 ? null : [u, v, Math.sqrt(1 - q)]; };

for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
  const p = mundo(x, y);
  if (!p) continue;
  const i = y * N + x, [X, Y, Z] = p;
  tem[i] = 1;
  const lat = Math.asin(Y) / G, lon = Math.atan2(X, Z) / G;
  const torce = (fbm(X * 3.4 + 9, Y * 3.4, Z * 3.4, 4) - 0.5) * 17 + (fbm(X * 11, Y * 11 + 3, Z * 11, 4) - 0.5) * 11;
  // Os mares vizinhos se juntam: soma dos campos, e não o maior deles.
  let campo = 0, escuro = 0;
  for (const b of MARES) {
    const dLon = (lon - b.b) * Math.cos(lat * G), d = (Math.hypot(lat - b.a, dLon / b.l) + torce) / b.r, f = Math.exp(-(Math.max(0, d) ** 3.2) * 0.72);
    campo += f;
    escuro += f * b.e;
  }
  const m = campo > 0.02 ? suave(0.45, 0.76, campo) * Math.min(1, escuro / campo) : 0;
  mar[i] = m;
  const manchas = fbm(X * 3.2 + 4, Y * 3.2, Z * 3.2, 5), fino = fbm(X * 26, Y * 26, Z * 26, 4);
  brilho[i] = mist(0.75 + (manchas - 0.5) * 0.3 + (fino - 0.5) * 0.24, 0.35 + (manchas - 0.5) * 0.34 + (fino - 0.5) * 0.1, m);
  altura[i] = (fbm(X * 9, Y * 9, Z * 9, 6) - 0.5) * mist(0.02, 0.0035, m) - m * 0.004;
}

function cratera(lat, lon, raio, raios) {
  const c = ponto(lat, lon), r = raio * G, alcance = raios ? r * 26 * raios + r * 3 : r * 2.1;
  const cx = N / 2 - c[0] * (N / 2), cy = N / 2 + c[1] * (N / 2), px = Math.ceil(alcance * (N / 2)) + 2;
  if (c[2] < 0.02) return;
  const giro = sorte() * 9, fundo = r * (raio > 1 ? 0.13 : 0.2);
  for (let y = Math.max(0, Math.floor(cy - px)); y < Math.min(N, cy + px); y++) for (let x = Math.max(0, Math.floor(cx - px)); x < Math.min(N, cx + px); x++) {
    const p = mundo(x, y);
    if (!p) continue;
    const i = y * N + x, d = Math.acos(limitar(p[0] * c[0] + p[1] * c[1] + p[2] * c[2], -1, 1)) / r;
    if (d < 2.1) {
      const borda = Math.exp(-((d - 1) ** 2) / 0.022) * fundo * 0.55, bacia = d < 1 ? -fundo * (1 - Math.min(1, d * d * 1.25)) - fundo * 0.12 : 0;
      altura[i] += borda + bacia + (d > 1 ? fundo * 0.3 * Math.exp(-(d - 1) * 3.4) : 0) + (raio > 1.2 ? fundo * 0.5 * Math.exp(-(d * d) / 0.02) : 0);
      brilho[i] += (d < 1 ? 0.03 : 0.05 * Math.exp(-(d - 1) * 4)) * (raio > 0.8 ? 1 : 0.7);
    }
    if (raios) {
      const ang = Math.atan2(p[1] - c[1], p[0] - c[0]) + giro;
      const fio = Math.max(0, ruido(Math.cos(ang) * 9 + 40, Math.sin(ang) * 9 + 40, giro) - 0.42) * 1.72;
      const falha = 0.45 + 0.75 * fbm(p[0] * 22, p[1] * 22, p[2] * 22, 3);
      brilho[i] += raios * (0.6 * fio * falha * Math.exp(-d / (11 * raios + 3)) * suave(0.9, 2, d) + 0.24 * Math.exp(-d / 1.7));
    }
  }
}
// As pequenas primeiro, de todos os tamanhos: muitas pequenas, poucas grandes, menos nos mares.
for (let k = 0; k < 5200; k++) {
  const u = sorte() * 2 - 1, t = sorte() * Math.PI - Math.PI / 2, lat = Math.asin(u) / G, lon = t / G, raio = 0.22 * (1 - sorte() * 0.985) ** -0.55;
  const c = ponto(lat, lon), i = Math.floor(N / 2 + c[1] * (N / 2)) * N + Math.floor(N / 2 - c[0] * (N / 2));
  if (mar[i] > 0.4 && (raio > 0.6 || sorte() < 0.72)) continue;
  cratera(lat, lon, Math.min(raio, 2.6), sorte() < 0.012 && raio < 0.6 ? 0.22 : 0);
}
for (const [a, b, r, c] of CONHECIDAS) cratera(a, b, r, c);

// A inclinação do chão em cada ponto, vista de frente.
const tomX = new Float32Array(N * N), tomY = new Float32Array(N * N), F = 1.0;
for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) {
  const i = y * N + x;
  if (!tem[i] || !tem[i - 1] || !tem[i + 1] || !tem[i - N] || !tem[i + N]) continue;
  tomX[i] = ((altura[i + 1] - altura[i - 1]) / 2) * (N / 2) * F;
  tomY[i] = ((altura[i + N] - altura[i - N]) / 2) * (N / 2) * F;
}

const cinza = (origem, f) => { const b = Buffer.alloc(N * N); for (let i = 0; i < N * N; i++) b[i] = Math.round(limitar(f(origem[i])) * 255); return sharp(b, { raw: { width: N, height: N, channels: 1 } }).resize(FACE, FACE, { kernel: "lanczos3" }).extractChannel(0).raw().toBuffer(); };
const paineis = await Promise.all([cinza(brilho, (v) => v), cinza(tomX, (v) => 0.5 + v * 0.9), cinza(tomY, (v) => 0.5 + v * 0.9)]);
const junto = Buffer.alloc(FACE * 3 * FACE);
paineis.forEach((p, k) => { for (let y = 0; y < FACE; y++) p.copy(junto, y * FACE * 3 + k * FACE, y * FACE, (y + 1) * FACE); });
const a = await sharp(junto, { raw: { width: FACE * 3, height: FACE, channels: 1 } }).webp({ quality: 86 }).toFile("public/arte/lua/face.webp");

// As luas pequenas usam a mesma conta de luz da grande (lib/templo/luzDaLua.ts).
const { acender } = await import("../lib/templo/luzDaLua.ts");
const tira = Buffer.alloc(MINI * COLUNAS * MINI * Math.ceil(FASES / COLUNAS) * 4), larg = MINI * COLUNAS;
const grande = new Uint8ClampedArray(FACE * FACE * 4);
for (let k = 0; k < FASES; k++) {
  acender(grande, FACE, { brilho: paineis[0], tomX: paineis[1], tomY: paineis[2], passo: 1, inicio: [0, 0, 0], linha: FACE }, (k * 360) / FASES);
  const m = await sharp(Buffer.from(grande.buffer), { raw: { width: FACE, height: FACE, channels: 4 } }).resize(MINI, MINI, { kernel: "lanczos3" }).raw().toBuffer();
  const cx = (k % COLUNAS) * MINI, cy = Math.floor(k / COLUNAS) * MINI;
  for (let y = 0; y < MINI; y++) m.copy(tira, ((cy + y) * larg + cx) * 4, y * MINI * 4, (y + 1) * MINI * 4);
}
const b = await sharp(tira, { raw: { width: larg, height: tira.length / 4 / larg, channels: 4 } }).webp({ quality: 82, alphaQuality: 90 }).toFile("public/arte/lua/fases.webp");
console.log("face", a.size, "fases", b.size);
