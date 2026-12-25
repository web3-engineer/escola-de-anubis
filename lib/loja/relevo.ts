/** Distância ao quadrado até o zero mais próximo, numa linha (Felzenszwalb e Huttenlocher). */
function linha(f: Float64Array, n: number): Float64Array {
  const [d, v, z] = [new Float64Array(n), new Int32Array(n), new Float64Array(n + 1)];
  let k = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s: number;
    do {
      const p = v[k]!;
      s = (f[q]! + q * q - (f[p]! + p * p)) / (2 * q - 2 * p);
    } while (s <= z[k]! && --k >= 0);
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1]! < q) k++;
    d[q] = (q - v[k]!) ** 2 + f[v[k]!]!;
  }
  return d;
}

/** A meia largura do produto em volta de cada ponto: grande no corpo, pequena numa haste. */
function meiaLargura(dist: Float32Array, w: number, h: number) {
  const f = Math.max(1, Math.ceil(Math.max(w, h) / 80));
  const [W, H] = [Math.ceil(w / f), Math.ceil(h / f)];
  const d = new Float32Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = Math.floor(y / f) * W + Math.floor(x / f);
    d[i] = Math.max(d[i]!, dist[y * w + x]!);
  }
  let r = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const eu = d[y * W + x]!;
    if (!eu) continue;
    // Se a roda do vizinho já cobre a minha, a dele basta.
    let coberta = false;
    for (let b = -1; b <= 1 && !coberta; b++) for (let a = -1; a <= 1; a++) if ((a || b) && x + a >= 0 && x + a < W && y + b >= 0 && y + b < H && d[(y + b) * W + x + a]! >= eu + f * Math.hypot(a, b)) coberta = true;
    if (coberta) continue;
    const n = Math.max(1, Math.ceil(eu / f));
    for (let b = Math.max(0, y - n); b <= Math.min(H - 1, y + n); b++) for (let a = Math.max(0, x - n); a <= Math.min(W - 1, x + n); a++) if (Math.hypot(a - x, b - y) <= n) r[b * W + a] = Math.max(r[b * W + a]!, eu);
  }
  for (let vez = 0; vez < 2; vez++) {
    r = r.map((v, i) => {
      if (!v) return 0;
      const [x, y] = [i % W, Math.floor(i / W)];
      let [soma, q] = [0, 0];
      for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) if (r[b * W + a]) { soma += r[b * W + a]!; q++; }
      return soma / q;
    });
  }
  return (x: number, y: number) => r[Math.floor(y / f) * W + Math.floor(x / f)]!;
}

export type Relevo = {
  /** Metade da espessura em cada ponto, na mesma unidade da grade. */
  z: Float32Array;
  /** Onde o produto toca o chão, de 0 a 1 na largura. */
  pe: [number, number];
};

/**
 * O volume de um produto tirado só da silhueta: a beira arredonda e o meio é cheio, como num relevo de templo visto dos dois
 * lados. A foto não conta a profundidade verdadeira; isto é o bastante para girar um pouco e sentir o corpo dele.
 */
export function relevo(alfa: Uint8Array, w: number, h: number): Relevo {
  // Uma moldura vazia em volta, menos embaixo: a base é reta e assenta no chão.
  const [W, H] = [w + 2, h + 1];
  const LONGE = 1e9;
  const g = new Float64Array(W * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (alfa[y * w + x]! >= 128) g[(y + 1) * W + x + 1] = LONGE;
  // O pé em arco de um frasco visto de cima: o vão entre o arco e o chão conta como cheio, senão o volume cairia num degrau.
  for (let x = 0; x < w; x++) {
    let y = h - 1;
    while (y >= h * 0.93 && alfa[y * w + x]! < 128) y--;
    if (y >= h * 0.93) for (; y < h; y++) g[(y + 1) * W + x + 1] = LONGE;
  }
  for (let x = 0; x < W; x++) {
    const d = linha(Float64Array.from({ length: H }, (_, y) => g[y * W + x]!), H);
    for (let y = 0; y < H; y++) g[y * W + x] = Math.min(LONGE, d[y]!);
  }
  // A subida começa um pouco para dentro: em cima da beira a foto já é transparente, e a parede sumiria.
  const BEIRA = 1.5;
  const dist = new Float32Array(w * h);
  let maior = 0;
  for (let y = 0; y < h; y++) {
    const d = linha(g.slice((y + 1) * W, (y + 2) * W), W);
    for (let x = 0; x < w; x++) maior = Math.max(maior, (dist[y * w + x] = Math.max(0, Math.sqrt(d[x + 1]!) - BEIRA)));
  }
  let z = new Float32Array(w * h);
  if (maior === 0) return { z, pe: [0, 1] };
  const P = 2.4;
  const raio = meiaLargura(dist, w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x;
    if (!dist[i]) continue;
    const r = Math.max(raio(x, y), dist[i]!);
    z[i] = 0.52 * Math.min(maior, 1.7 * r) * (1 - Math.max(0, 1 - dist[i]! / r) ** P) ** (1 / P);
  }
  // Alisa a crista do meio e os degraus da beira.
  for (let vez = 0; vez < 5; vez++) {
    const n = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!dist[i]) continue;
        let [soma, q] = [0, 0];
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
          const [X, Y] = [x + a, Math.min(h - 1, y + b)];
          if (X < 0 || X >= w || Y < 0) { q++; continue; }
          soma += z[Y * w + X]!;
          q++;
        }
        n[i] = soma / q;
      }
    }
    z = n;
  }
  // A beira fecha em zero: frente e verso se encontram sem fresta.
  for (let i = 0; i < z.length; i++) z[i]! *= Math.min(1, dist[i]! / 2.5);
  let [p0, p1] = [w, -1];
  for (let y = h - Math.max(1, Math.round(h * 0.03)); y < h; y++) for (let x = 0; x < w; x++) if (alfa[y * w + x]! >= 128) [p0, p1] = [Math.min(p0, x), Math.max(p1, x)];
  return { z, pe: p1 < 0 ? [0, 1] : [p0 / w, (p1 + 1) / w] };
}
