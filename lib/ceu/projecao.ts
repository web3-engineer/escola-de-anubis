/** A geometria do céu: do catálogo (J2000) para o horizonte de um lugar, e dele para a tela. Tudo em vetores unitários. */
export type V3 = readonly [number, number, number];
/** Matriz 3×3 por linhas. */
export type M3 = readonly [V3, V3, V3];

const RAD = Math.PI / 180;

export const direcao = (ra: number, dec: number): V3 => [Math.cos(dec * RAD) * Math.cos(ra * RAD), Math.cos(dec * RAD) * Math.sin(ra * RAD), Math.sin(dec * RAD)];
export const escalar = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const aplicar = (m: M3, v: V3): V3 => [escalar(m[0], v), escalar(m[1], v), escalar(m[2], v)];
export const multiplicar = (a: M3, b: M3): M3 => {
  const linha = (l: V3): V3 => [0, 1, 2].map((c) => l[0] * b[0][c]! + l[1] * b[1][c]! + l[2] * b[2][c]!) as unknown as V3;
  return [linha(a[0]), linha(a[1]), linha(a[2])];
};
/** Gira o céu em volta do polo (radianos): é o que a Terra faz ao longo da noite. */
export const girar = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];

/** Para onde se olha: azimute (norte 0°, leste 90°) e altura. O horizonte é (norte, oeste, zênite); a câmera, (direita, cima, frente). */
export function camera(az: number, alt: number): M3 {
  const [sa, ca, sh, ch] = [Math.sin(az * RAD), Math.cos(az * RAD), Math.sin(alt * RAD), Math.cos(alt * RAD)];
  return [
    [-sa, -ca, 0],
    [-sh * ca, sh * sa, ch],
    [ch * ca, -ch * sa, sh],
  ];
}

/** Projeção estereográfica: as constelações mantêm a forma mesmo num campo largo. null para o que está atrás. */
export const projetar = (c: V3): [number, number] | null => (c[2] < -0.6 ? null : [c[0] / (1 + c[2]), c[1] / (1 + c[2])]);

/** Meia altura da tela na projeção: em pé, cabem 105° de céu; deitada, 80°. */
export const meiaAltura = (proporcao: number) => Math.tan(((proporcao < 1 ? 105 : 80) * RAD) / 4);

type Olhavel = { horizonte: M3; corpos: readonly { v: V3; peso: number }[] };

/** Escolhe o pedaço mais rico do céu daquela hora: estrelas claras, a Lua e os planetas que estavam acima do horizonte. */
export function escolherOlhar(ceu: Olhavel, estrelas: readonly { v: V3; mag: number }[], proporcao: number) {
  const my = meiaAltura(proporcao);
  const mx = my * proporcao;
  const alvos = [...estrelas.filter((e) => e.mag < 2.8).map((e) => ({ v: e.v, peso: 3.4 - e.mag })), ...ceu.corpos]
    .map((o) => ({ h: aplicar(ceu.horizonte, o.v), peso: o.peso }))
    .filter((o) => o.h[2] > 0.08);
  let melhor = { az: 180, alt: 48, nota: -1 };
  for (const alt of proporcao < 1 ? [44, 52] : [34, 42])
    for (let az = 0; az < 360; az += 10) {
      const c = camera(az, alt);
      let nota = 0;
      for (const { h, peso } of alvos) {
        const p = projetar(aplicar(c, h));
        if (!p) continue;
        const longe = Math.max(Math.abs(p[0]) / mx, Math.abs(p[1]) / my);
        if (longe < 0.9) nota += peso * (1 - 0.6 * longe);
      }
      if (nota > melhor.nota) melhor = { az, alt, nota };
    }
  return { az: melhor.az, alt: melhor.alt };
}
