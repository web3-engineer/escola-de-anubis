/** O cartão medido na página: a posição dentro da lista e o tamanho. */
export type Caixa = { x: number; y: number; w: number; h: number };
/** O trecho do fio que chega ao cartão e o que corre pela borda dele, em coordenadas do próprio cartão. */
export type Trecho = { entrada: string; borda: string };

/** Quanto o fio desce do título até o primeiro cartão. */
const DESCIDA = 150;
const RAIO = 30;
/** De onde o fio nasce, em coordenadas do primeiro cartão. */
export const INICIO = { x: RAIO + 14, y: -DESCIDA };

/** Lado a lado (computador) ou um embaixo do outro (celular)? */
export const ladoALado = (c: Caixa[]) => c.length > 1 && Math.abs(c[1]!.y - c[0]!.y) < 4;

/**
 * Um fio só, do título ao último cartão. Lado a lado, ele ondula: passa por baixo do primeiro, por cima do segundo e
 * abraça o terceiro até a flor de lótus. Empilhados, desce por um lado de cada cartão e sai pelo meio, embaixo.
 */
export function fioDoCaminho(caixas: Caixa[], raio = RAIO): Trecho[] {
  const deitado = ladoALado(caixas);
  return caixas.map((c, i) => {
    const { w, h } = c;
    const r = Math.min(raio, w / 2, h / 2);
    const [m, v] = [w / 2, h / 2];
    const antes = caixas[i - 1];
    const x0 = INICIO.x;
    const esquerda = `H${r}A${r} ${r} 0 0 0 0 ${r}V${h - r}A${r} ${r} 0 0 0 ${r} ${h}`;
    const direita = `H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${h - r}A${r} ${r} 0 0 1 ${w - r} ${h}`;
    if (!antes) return { entrada: `M${x0} ${-DESCIDA}V0`, borda: `M${x0} 0${esquerda}${deitado ? `H${w - r}A${r} ${r} 0 0 0 ${w} ${h - r}V${v}` : `H${m}`}` };
    if (!deitado) return { entrada: `M${m} ${antes.y + antes.h - c.y}V0`, borda: `M${m} 0${i % 2 ? direita : esquerda}H${m}` };
    const entrada = `M${antes.x + antes.w - c.x} ${v}H0`;
    if (i % 2) return { entrada, borda: `M0 ${v}V${r}A${r} ${r} 0 0 1 ${r} 0H${w - r}A${r} ${r} 0 0 1 ${w} ${r}V${v}` };
    return { entrada, borda: `M0 ${v}V${h - r}A${r} ${r} 0 0 0 ${r} ${h}H${w - r}A${r} ${r} 0 0 0 ${w} ${h - r}V${r}A${r} ${r} 0 0 0 ${w - r} 0H${m}` };
  });
}

/** Quanto do percurso é a chegada a cada cartão; a borda vale 1. */
export const CHEGADA = 0.2;
const limitar = (n: number) => Math.min(1, Math.max(0, n));

/** Com o fio em `p` (de 0 ao número de cartões × (1 + CHEGADA)), quanto da chegada e da borda do cartão `i` já acendeu. */
export function aceso(p: number, i: number) {
  const q = p - i * (1 + CHEGADA);
  return { entrada: limitar(q / CHEGADA), borda: limitar(q - CHEGADA) };
}

/** Até onde o fio pode ir com a tela rolada: `linha` é a altura da tela que já foi lida, medida no topo da lista. */
export function alcance(caixas: Caixa[], linha: number) {
  const tudo = caixas.length * (1 + CHEGADA);
  if (ladoALado(caixas)) return linha > caixas[0]!.h * 0.35 ? tudo : 0;
  return caixas.reduce((p, c, i) => {
    const de = i ? caixas[i - 1]!.y + caixas[i - 1]!.h : c.y - DESCIDA;
    return p + limitar((linha - de) / Math.max(1, c.y - de)) * CHEGADA + limitar((linha - c.y) / c.h);
  }, 0);
}
