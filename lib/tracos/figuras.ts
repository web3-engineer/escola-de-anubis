/**
 * Figuras de geometria sagrada como listas ordenadas de traços (atributo `d` de path SVG, viewBox 0 0 400 400).
 * A ordem é a ordem em que se desenham: cada letra digitada no rito acende o próximo traço. Começa pela borda (o que
 * aparece em volta do formulário) e fecha para o centro.
 * Números arredondados a 2 casas, para o HTML do servidor e o do navegador coincidirem.
 */

export type NomeFigura = "octograma" | "metatron" | "flor";
export type Figura = { tracos: string[]; tamanho: number };

const TAMANHO = 400;
const C = TAMANHO / 2;
const r2 = (n: number) => {
  const v = Math.round(n * 100) / 100;
  return Object.is(v, -0) ? 0 : v;
};
const rad = (graus: number) => (graus * Math.PI) / 180;
const ponto = (cx: number, cy: number, r: number, graus: number): [number, number] => [cx + r * Math.cos(rad(graus)), cy + r * Math.sin(rad(graus))];

const linha = ([x1, y1]: [number, number], [x2, y2]: [number, number]) => `M${r2(x1)} ${r2(y1)}L${r2(x2)} ${r2(y2)}`;

/** Arco no sentido horário de `de` a `ate` graus (até 180°). */
function arco(cx: number, cy: number, r: number, de: number, ate: number) {
  const [x1, y1] = ponto(cx, cy, r, de);
  const [x2, y2] = ponto(cx, cy, r, ate);
  return `M${r2(x1)} ${r2(y1)}A${r2(r)} ${r2(r)} 0 0 1 ${r2(x2)} ${r2(y2)}`;
}

/** Um círculo inteiro num só traço (dois semicírculos). */
function circulo(cx: number, cy: number, r: number) {
  return `M${r2(cx + r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 1 ${r2(cx - r)} ${r2(cy)}A${r2(r)} ${r2(r)} 0 1 1 ${r2(cx + r)} ${r2(cy)}`;
}

/** Um círculo em `partes` arcos iguais, começando no topo. */
const circuloEmArcos = (cx: number, cy: number, r: number, partes: number) =>
  Array.from({ length: partes }, (_, i) => arco(cx, cy, r, -90 + (i * 360) / partes, -90 + ((i + 1) * 360) / partes));

/** Estrela de 8 pontas no círculo: anel, estrela {8/3}, os dois quadrados {8/2}, raios e anel interno. */
function octograma(simples: boolean): string[] {
  const R = 170;
  const v = (i: number) => ponto(C, C, R, -90 + i * 45);
  const anel = circuloEmArcos(C, C, R, 8);
  const estrela = Array.from({ length: 8 }, (_, i) => linha(v(i), v((i + 3) % 8)));
  if (simples) return [...anel, ...estrela];
  const quadrados = Array.from({ length: 8 }, (_, i) => linha(v(i), v((i + 2) % 8)));
  const rInterno = (R * Math.cos(rad(67.5))) / Math.cos(rad(22.5));
  const interno = circuloEmArcos(C, C, rInterno, 8);
  const raios = Array.from({ length: 8 }, (_, i) => linha(ponto(C, C, rInterno, -90 + i * 45), v(i)));
  return [...anel, ...estrela, ...quadrados, ...raios, ...interno];
}

/** Cubo de Metatron: as 78 linhas entre os centros (as longas primeiro) e os 13 círculos do Fruto da Vida, de fora para dentro. */
function metatron(simples: boolean): string[] {
  const r = 36;
  const centros: [number, number][] = [
    [C, C],
    ...Array.from({ length: 6 }, (_, i) => ponto(C, C, 2 * r, -90 + i * 60)),
    ...Array.from({ length: 6 }, (_, i) => ponto(C, C, 4 * r, -90 + i * 60)),
  ];
  const circulos = [...centros].reverse().map(([x, y]) => circulo(x, y, r));
  if (simples) {
    const raios = centros.slice(1).map((p) => linha(centros[0]!, p));
    const hexagonos = [7, 1].flatMap((ini) => Array.from({ length: 6 }, (_, i) => linha(centros[ini + i]!, centros[ini + ((i + 1) % 6)]!)));
    return [...hexagonos, ...circulos, ...raios];
  }
  const pares: { d: string; comp: number }[] = [];
  for (let a = 0; a < centros.length; a++)
    for (let b = a + 1; b < centros.length; b++) {
      const [x1, y1] = centros[a]!;
      const [x2, y2] = centros[b]!;
      pares.push({ d: linha(centros[a]!, centros[b]!), comp: Math.round(Math.hypot(x2 - x1, y2 - y1)) });
    }
  pares.sort((p, q) => q.comp - p.comp);
  return [...pares.map((p) => p.d), ...circulos];
}

/** Flor da Vida: o círculo que a envolve e os 19 círculos em arcos de 60°, de fora para dentro. */
function flor(simples: boolean): string[] {
  const r = 56;
  const semente: [number, number][] = [[C, C], ...Array.from({ length: 6 }, (_, i) => ponto(C, C, r, -90 + i * 60))];
  const anel2: [number, number][] = [
    ...Array.from({ length: 6 }, (_, i) => ponto(C, C, 2 * r, -90 + i * 60)),
    ...Array.from({ length: 6 }, (_, i) => ponto(C, C, Math.sqrt(3) * r, -60 + i * 60)),
  ];
  const centros = simples ? [...semente].reverse() : [...anel2, ...semente.slice(1), semente[0]!];
  const petalas = centros.flatMap(([x, y]) => circuloEmArcos(x, y, r, 6));
  const moldura = simples ? circuloEmArcos(C, C, 2 * r, 6) : circuloEmArcos(C, C, 3 * r, 12);
  return [...moldura, ...petalas];
}

const GERADORES: Record<NomeFigura, (simples: boolean) => string[]> = { octograma, metatron, flor };

export function figura(nome: NomeFigura, simples = false): Figura {
  return { tracos: GERADORES[nome](simples), tamanho: TAMANHO };
}

/** Selo das sete perguntas: o que se desenha e o que está aceso, conforme as respostas dadas até agora. */
export type Selo = { tracos: string[]; acesos: boolean[]; tamanho: number };

export const PONTAS_SELO = 7;
const OPCOES_SELO = 4;

/**
 * Heptagrama das sete perguntas: cada resposta acende o arco da sua ponta e dois traços que saem dela, escolhidos pela
 * opção (0: lados do heptágono, 1: estrela {7/2}, 2: estrela {7/3}, 3: raio ao centro e um pequeno círculo na ponta).
 * Com as sete respondidas, acende também o círculo interno. Cada conjunto de respostas desenha um selo diferente.
 */
export function seloDasRespostas(respostas: readonly (number | undefined)[]): Selo {
  const R = 170;
  const v = (k: number) => ponto(C, C, R, -90 + (((k % PONTAS_SELO) + PONTAS_SELO) % PONTAS_SELO) * (360 / PONTAS_SELO));
  const tracos: string[] = [];
  const acesos: boolean[] = [];
  const por = (d: string, aceso: boolean) => {
    tracos.push(d);
    acesos.push(aceso);
  };

  for (let k = 0; k < PONTAS_SELO; k++) {
    const r = respostas[k];
    const respondida = r !== undefined;
    por(arco(C, C, R, -90 + k * (360 / PONTAS_SELO), -90 + (k + 1) * (360 / PONTAS_SELO)), respondida);
    for (let o = 0; o < OPCOES_SELO; o++) {
      const escolhida = respondida && r === o;
      if (o < 3) {
        por(linha(v(k), v(k + o + 1)), escolhida);
        por(linha(v(k), v(k - o - 1)), escolhida);
      } else {
        por(linha(v(k), [C, C]), escolhida);
        const [x, y] = v(k);
        por(circulo(x, y, 14), escolhida);
      }
    }
  }
  const completo = respostas.length >= PONTAS_SELO && respostas.slice(0, PONTAS_SELO).every((r) => r !== undefined);
  for (const d of circuloEmArcos(C, C, 70, PONTAS_SELO)) por(d, completo);
  return { tracos, acesos, tamanho: TAMANHO };
}

/** O céu da revelação do Selo: os traços e a fase em que cada um acende (0 roda, 1–4 pontos, 5 polígono e estrela). */
export type Ceu = { tracos: string[]; fases: number[]; tamanho: number };
export const FASES_CEU = 5;

/**
 * Roda do zodíaco com o mapa da pessoa: Áries (0°) à esquerda, signos no sentido anti-horário. Cada ponto (Sol, Lua,
 * Ascendente, Nodo Norte) é um raio do centro até o seu grau e um pequeno círculo; no fim, os pontos se ligam num
 * polígono e surge uma estrela com tantas pontas quanto o raio dominante (1: círculo; 2: diâmetro e círculo).
 */
export function ceuDoMapa(c: { sol: number; lua: number; asc: number | null; nodo: number; raio: number }): Ceu {
  const tracos: string[] = [];
  const fases: number[] = [];
  const por = (d: string, fase: number) => {
    tracos.push(d);
    fases.push(fase);
  };
  const noCeu = (lon: number, r: number): [number, number] => [C - r * Math.cos(rad(lon)), C + r * Math.sin(rad(lon))];
  const R_FORA = 176;
  const R_DENTRO = 150;

  // Fase 0: a roda (dois anéis em 12 arcos e as 12 divisões entre eles).
  for (const d of circuloEmArcos(C, C, R_FORA, 12)) por(d, 0);
  for (const d of circuloEmArcos(C, C, R_DENTRO, 12)) por(d, 0);
  for (let k = 0; k < 12; k++) por(linha(noCeu(k * 30, R_DENTRO), noCeu(k * 30, R_FORA)), 0);

  // Fases 1–4: os pontos, na ordem em que aparecem na revelação.
  const pontos: [number, number][] = [];
  [c.sol, c.lua, c.asc, c.nodo].forEach((lon, i) => {
    if (lon === null) return;
    const p = noCeu(lon, R_DENTRO);
    pontos.push([lon, i]);
    por(linha(noCeu(lon, 18), p), i + 1);
    por(circulo(p[0], p[1], 7), i + 1);
  });

  // Fase 5: o polígono do mapa (pontos em ordem de longitude) e a estrela do raio dominante.
  const ordem = [...pontos].sort((a, b) => a[0] - b[0]).map(([lon]) => noCeu(lon, R_DENTRO));
  ordem.forEach((p, i) => por(linha(p, ordem[(i + 1) % ordem.length]!), FASES_CEU));
  const n = Math.max(1, Math.min(7, Math.round(c.raio)));
  const rEstrela = 88;
  if (n <= 2) {
    por(circulo(C, C, rEstrela), FASES_CEU);
    if (n === 2) por(linha([C, C - rEstrela], [C, C + rEstrela]), FASES_CEU);
  } else {
    const passo = n < 5 ? 1 : Math.floor((n - 1) / 2);
    const v = (i: number) => ponto(C, C, rEstrela, -90 + (i * 360) / n);
    for (let i = 0; i < n; i++) por(linha(v(i), v((i + passo) % n)), FASES_CEU);
  }
  return { tracos, fases, tamanho: TAMANHO };
}
