import type { Cores } from "./cena";

/**
 * A mandala do rito: cada campo preenchido desenha a sua camada em volta da roda. Letra a letra nos campos escritos,
 * de uma vez (em varredura) no dia e na hora. Apagar desfaz; seguir para o próximo cartão fecha a camada.
 */
export const CAMADAS = ["principios", "nome", "senha", "data", "hora", "cidade", "perguntas"] as const;
export type Camada = (typeof CAMADAS)[number];

/** Linha de (x1,y1) a (x2,y2) ou arco de centro (x,y); medidas em raios da roda. */
type Traco = { t: "l"; x1: number; y1: number; x2: number; y2: number } | { t: "a"; x: number; y: number; r: number; de: number; ate: number };
/** Traços que se desenham juntos, em quatro pontos opostos: assim toda letra aparece, mesmo com o cartão na frente. */
type Batida = Traco[];

const VOLTA = Math.PI * 2;
const TOPO = -VOLTA / 4;
const ponto = (r: number, a: number): [number, number] => [r * Math.cos(a), r * Math.sin(a)];
const linha = ([x1, y1]: [number, number], [x2, y2]: [number, number]): Traco => ({ t: "l", x1, y1, x2, y2 });
const arco = (x: number, y: number, r: number, de: number, ate: number): Traco => ({ t: "a", x, y, r, de, ate });

/** Reparte `n` posições em batidas de quatro pontos opostos (n múltiplo de 4). */
function emCruz(n: number, traco: (i: number) => Traco | Traco[]): Batida[] {
  return Array.from({ length: n / 4 }, (_, g) => [0, 1, 2, 3].flatMap((k) => traco(g + (k * n) / 4)));
}
/** Uma posição por batida, em volta: a varredura do sol e a do ponteiro. */
const emVolta = (n: number, traco: (i: number) => Traco | Traco[]): Batida[] => Array.from({ length: n }, (_, i) => [traco(i)].flat());

/** Um lado de uma pétala: arco que sai da base (raio `r1`) e chega à ponta (raio `r2`). `lado` é 1 ou -1. */
function petala(a: number, r1: number, r2: number, meia: number, lado: 1 | -1): Traco {
  const [bx, by] = ponto(r1, a + lado * meia);
  const [px, py] = ponto(r2, a);
  const [mx, my] = [(bx + px) / 2, (by + py) / 2];
  const corda = Math.hypot(px - bx, py - by);
  // O centro do arco fica do outro lado do eixo da pétala: é o que a faz bojuda.
  const k = 0.62;
  const cx = mx + lado * (py - by) * k;
  const cy = my - lado * (px - bx) * k;
  const r = corda * Math.hypot(0.5, k);
  const de = Math.atan2(by - cy, bx - cx);
  let ate = Math.atan2(py - cy, px - cx);
  while (ate - de > Math.PI) ate -= VOLTA;
  while (ate - de < -Math.PI) ate += VOLTA;
  return arco(cx, cy, r, de, ate);
}

const DOZE = VOLTA / 12;
const VINTE_E_QUATRO = VOLTA / 24;
const LADOS = [1, -1] as const;

const DESENHO: Record<Camada, Batida[]> = {
  // Cada confirmação fecha metade do anel que guarda a roda.
  principios: [0, 1].map((m) => Array.from({ length: 6 }, (_, k) => arco(0, 0, 1.04, TOPO + (2 * k + m) * DOZE, TOPO + (2 * k + m + 1) * DOZE))),
  // Doze pétalas, com a nervura: a flor do nome.
  nome: [
    ...LADOS.flatMap((l) => emCruz(12, (i) => petala(TOPO + i * DOZE, 1.04, 1.2, DOZE / 2, l))),
    ...LADOS.flatMap((l) => emCruz(12, (i) => petala(TOPO + i * DOZE, 1.04, 1.14, DOZE / 4, l))),
  ],
  // As pétalas de trás; ao repetir a senha, os quadrados e os triângulos que trancam o centro.
  senha: [
    ...LADOS.flatMap((l) => emCruz(12, (i) => petala(TOPO + (i + 0.5) * DOZE, 1.1, 1.24, DOZE / 3, l))),
    ...emCruz(12, (i) => linha(ponto(0.82, TOPO + i * DOZE), ponto(0.82, TOPO + (i + 3) * DOZE))),
    ...emCruz(12, (i) => linha(ponto(0.82, TOPO + i * DOZE), ponto(0.82, TOPO + (i + 4) * DOZE))),
  ],
  // O dia: o sol dá uma volta e deixa a sua órbita, com as luas em doze casas.
  data: emVolta(24, (i) => [
    arco(0, 0, 1.27, TOPO + i * VINTE_E_QUATRO, TOPO + (i + 1) * VINTE_E_QUATRO),
    ...(i % 2 ? [] : [arco(...ponto(0.66, TOPO + i * VINTE_E_QUATRO), 0.16, TOPO, TOPO + VOLTA)]),
  ]),
  // A hora: vinte e quatro raios.
  hora: emVolta(24, (i) => linha(ponto(1.27, TOPO + i * VINTE_E_QUATRO), ponto(i % 2 ? 1.3 : 1.33, TOPO + i * VINTE_E_QUATRO))),
  // A cidade: o horizonte e os seus doze pontos.
  cidade: [
    ...emCruz(24, (i) => arco(0, 0, 1.35, TOPO + i * VINTE_E_QUATRO, TOPO + (i + 1) * VINTE_E_QUATRO)),
    ...emCruz(12, (i) => arco(...ponto(1.35, TOPO + (i + 0.5) * DOZE), 0.022, 0, VOLTA)),
  ],
  // As respostas: o grande lótus que liga o centro ao horizonte.
  perguntas: LADOS.flatMap((l) => emCruz(12, (i) => petala(TOPO + (i + 0.5) * DOZE, 0.5, 1.35, DOZE / 2, l))),
};

const batidas = CAMADAS.flatMap((c) => DESENHO[c].map((tracos) => ({ camada: c, tracos, p: 0, calor: 0 })));
const inicio = (c: Camada) => batidas.findIndex((b) => b.camada === c);
export const TOTAL = batidas.length;

/** Quantas batidas devem estar desenhadas. */
let alvo = 0;
export const alvoAtual = () => alvo;

/** Tudo antes de `camada` está feito; dela, só a `fracao` (0 a 1) preenchida. Sem camada: a mandala inteira. */
export function preencher(camada?: Camada, fracao = 0) {
  alvo = camada ? inicio(camada) + Math.round(DESENHO[camada].length * Math.max(0, Math.min(1, fracao))) : TOTAL;
}

/** Fração de um campo escrito em que `cheio` letras completam o desenho. */
export const letras = (texto: string, cheio: number) => Math.min(1, texto.trim().length / cheio);

const DURACAO = 0.55;
/** Avança o desenho rumo ao alvo. Devolve falso quando não há mais nada a mudar. */
export function avancar(dt: number, calmo: boolean): boolean {
  let mexeu = false;
  const faltam = batidas.reduce((n, b, i) => n + (i < alvo && b.p < 1 ? 1 : 0), 0);
  // Com muito a desenhar (voltou no meio do rito), o traço se apressa.
  const passo = (dt / DURACAO) * (1 + faltam / 10);
  let liberada = true;
  batidas.forEach((b, i) => {
    const quer = i < alvo ? 1 : 0;
    const antes = b.p;
    if (b.p !== quer) {
      if (calmo) {
        b.p = quer;
        b.calor = 0;
      } else if (!quer) b.p = Math.max(0, b.p - (dt / DURACAO) * 2.2);
      else if (liberada) {
        b.p = Math.min(1, b.p + passo);
        b.calor = 1;
      }
      mexeu = true;
    } else if (b.calor > 0) {
      b.calor = calmo ? 0 : Math.max(0, b.calor - dt / 1.4);
      mexeu = true;
    }
    // A próxima só começa num quadro seguinte, quando esta já se vê: é o que faz a varredura.
    if (quer && antes < 0.2) liberada = false;
  });
  return mexeu;
}

/** Desenha por cima da roda, no mesmo centro e raio (`R` em pixels). */
export function desenharMandala(c: CanvasRenderingContext2D, cx: number, cy: number, R: number, giro: number, cores: Cores) {
  c.save();
  c.translate(cx, cy);
  c.rotate(giro);
  c.lineCap = "round";
  for (const b of batidas) {
    if (b.p <= 0) continue;
    const p = b.p * (2 - b.p);
    c.beginPath();
    for (const t of b.tracos) {
      if (t.t === "l") {
        c.moveTo(t.x1 * R, t.y1 * R);
        c.lineTo((t.x1 + (t.x2 - t.x1) * p) * R, (t.y1 + (t.y2 - t.y1) * p) * R);
      } else {
        c.moveTo((t.x + t.r * Math.cos(t.de)) * R, (t.y + t.r * Math.sin(t.de)) * R);
        c.arc(t.x * R, t.y * R, t.r * R, t.de, t.de + (t.ate - t.de) * p, t.ate < t.de);
      }
    }
    // Recém-traçado é claro e forte; depois assenta no dourado.
    c.strokeStyle = b.calor > 0.35 ? cores.claro : cores.ouro;
    c.globalAlpha = 0.5 + 0.45 * b.calor;
    c.lineWidth = 1 + 1.1 * b.calor;
    c.stroke();
  }
  c.restore();
}
