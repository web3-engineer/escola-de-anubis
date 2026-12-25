/** Os três quadros de cinza da face (scripts/gerar-lua.mjs): o brilho do chão e a inclinação do relevo. */
export type Face = { brilho: ArrayLike<number>; tomX: ArrayLike<number>; tomY: ArrayLike<number>; /** Bytes por ponto. */ passo: number; /** Onde começa cada quadro. */ inicio: readonly [number, number, number]; /** Pontos por linha. */ linha: number };

const TAU = Math.PI * 2;

/**
 * Acende a Lua com o Sol da fase (0 = nova, 90 = quarto crescente, 180 = cheia, 270 = quarto minguante), vista do
 * Brasil: a crescente começa pela esquerda. O relevo aparece na beira da sombra, como no céu. Pinta RGBA em `saida`.
 */
export function acender(saida: Uint8ClampedArray, lado: number, f: Face, angulo: number): void {
  const a = (angulo / 360) * TAU, sx = -Math.sin(a), sz = -Math.cos(a), r = lado / 2;
  // Perto da nova, a luz que volta da Terra deixa ver o lado escuro.
  const cinzenta = 0.03 + 0.035 * ((1 + Math.cos(a)) / 2);
  for (let y = 0; y < lado; y++) {
    const v = (y + 0.5 - r) / r;
    for (let x = 0; x < lado; x++) {
      const u = (x + 0.5 - r) / r, o = (y * lado + x) * 4, q = Math.sqrt(u * u + v * v), beira = Math.min(1, Math.max(0, (1 - q) * r));
      if (beira <= 0) { saida[o + 3] = 0; continue; }
      const z = Math.sqrt(Math.max(0, 1 - q * q)), i = (y * f.linha + x) * f.passo;
      const chao = f.brilho[f.inicio[0] + i]! / 255, gx = (f.tomX[f.inicio[1] + i]! / 255 - 0.5) / 0.9, gy = (f.tomY[f.inicio[2] + i]! / 255 - 0.5) / 0.9;
      // A normal da esfera, inclinada pelo relevo.
      const nx = u - gx * 1.15, ny = v - gy * 1.15, nz = z, n = Math.hypot(nx, ny, nz) || 1;
      const liso = u * sx + z * sz, luz = (nx * sx + nz * sz) / n;
      // Lommel-Seeliger: a Lua cheia é chapada, sem borda escura. Depois da linha da noite nada acende.
      const dia = Math.min(1, Math.max(0, (liso + 0.05) / 0.16)), mu = Math.max(0, luz);
      const claro = ((mu * 2) / (mu + Math.max(0.05, z)) * 0.44 + mu * 0.56) * dia;
      const tom = chao * (claro * 1.08 + cinzenta), b = Math.pow(Math.min(1, tom), 0.86) * 255;
      const noite = 1 - Math.min(1, claro * 3);
      saida[o] = b * (1.02 - 0.18 * noite);
      saida[o + 1] = b * (0.975 - 0.07 * noite);
      saida[o + 2] = b * (0.9 + 0.24 * noite);
      saida[o + 3] = beira * 255;
    }
  }
}
