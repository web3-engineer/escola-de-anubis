import { GLIFO_SIGNO } from "@/lib/astro/nomes";
import { GLIFOS } from "./glifos";
import { desenharOlho, type Olho } from "./olho";

/** Pontas da estrela da roda. Cada passo do rito acende a sua parte; as sete acesas fecham o Selo. */
export const PONTAS = 7;

/** Quantas pontas acesas em cada momento do rito. */
export const MARCO = { principios: 0, nome: 0, senha: 1, data: 2, hora: 2, cidade: 3, perguntas: 4, selo: 7 } as const;

/** Estado vivo da roda, partilhado entre a abertura e o fundo dos cartões para que uma continue a outra sem salto. */
export const roda = { giro: 0, acesas: 0, brilho: 0 };
export const acender = (n: number) => {
  roda.acesas = Math.max(0, Math.min(PONTAS, n));
};
export const brilhar = () => {
  roda.brilho = Math.min(1, roda.brilho + 0.35);
};

/** Fração do menor lado da tela que o raio da roda ocupa na abertura. */
export const RAIO = 0.4;
/**
 * Como a roda descansa atrás dos cartões; a abertura termina exatamente assim. Em tela alta (celular) ela cresce para
 * aparecer acima e abaixo do cartão, que ocupa quase toda a largura.
 */
export const repouso = (w: number, h: number) => ({ alfa: 0.3, escala: Math.max(1.45, (0.36 * h) / (RAIO * Math.min(w, h))) });
/** Velocidade da roda em repouso (radianos por segundo). */
export const GIRO_REPOUSO = 0.05;
export const DURACAO_ABERTURA = 6.9;

const limitar = (v: number) => Math.max(0, Math.min(1, v));
const suave = (v: number) => v * v * (3 - 2 * v);

/** A chuva cai, a roda se desenha e, em `recua`, vai para trás do primeiro cartão. `seca`: quando a chuva começa a parar. */
function quadroDaRoda(s: number, w: number, h: number, seca: number, recua: number) {
  const final = repouso(w, h);
  const recuo = suave(limitar((s - recua) / 1.5));
  return {
    chuva: s < seca ? limitar(s / 0.8) : 1 - limitar((s - seca) / 1.2),
    traco: suave(limitar((s - 0.3) / 3.6)),
    alfa: 1 - recuo * (1 - final.alfa),
    escala: 1 + recuo * (final.escala - 1),
    giro: GIRO_REPOUSO + (1 - recuo) * 0.3,
  };
}

/** A abertura no tempo (segundos): com a roda pronta, o Olho de Hórus brilha e se desfaz; no lugar dele entra o cartão. */
export function quadroDaAbertura(s: number, w: number, h: number) {
  const olho: Olho = { alfa: 1, brilho: suave(limitar((s - 3.8) / 1.1)), desfeito: limitar((s - 5.1) / 1.7) };
  return { ...quadroDaRoda(s, w, h, 4.1, 5.3), olho, fim: s >= DURACAO_ABERTURA };
}

/** A entrada de quem já é da casa: a mesma cena, mais curta, que termina no escuro de onde a página de dentro se acende. */
export const DURACAO_ENTRADA = 3.6;
export function quadroDaEntrada(s: number, w: number, h: number) {
  const q = quadroDaRoda((s * 6.2) / DURACAO_ENTRADA, w, h, 4.4, 4.6);
  const alfa = q.alfa * (1 - suave(limitar((s - DURACAO_ENTRADA + 0.9) / 0.8)));
  const olho: Olho = { alfa, brilho: 0, desfeito: 0 };
  return { ...q, alfa, olho, fim: s >= DURACAO_ENTRADA };
}

/** `luz` e `brasa` são o clarão e o miolo do Olho aceso. */
export type Cores = { ouro: string; claro: string; apagado: string; luz: string; brasa: string };
/** As cores do tema atual (claro ou escuro), lidas do CSS. */
export function lerCores(): Cores {
  const css = getComputedStyle(document.documentElement);
  const v = (n: string, padrao: string) => css.getPropertyValue(n).trim() || padrao;
  const claro = document.documentElement.dataset.tema === "claro";
  return { ouro: v("--color-ouro", "#dfc181"), claro: claro ? "#4a3510" : "#fbeecb", apagado: v("--color-bronze", "#b2a48c"), luz: claro ? "#e9a92c" : "#ffcf6b", brasa: claro ? "#d08a12" : "#fff6dc" };
}

/** Ajusta o canvas ao tamanho da tela com nitidez, sem passar de 2× (celular). */
export function ajustar(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
  const d = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  canvas.width = Math.round(w * d);
  canvas.height = Math.round(h * d);
  ctx.setTransform(d, 0, 0, d, 0, 0);
  return { w, h };
}

const VOLTA = Math.PI * 2;
const SIGNOS = Object.values(GLIFO_SIGNO);

/** Desenha a roda inteira ou até `traco` (0 a 1). O Olho no centro só aparece na abertura: atrás dos cartões ele já se desfez. */
export function desenharRoda(c: CanvasRenderingContext2D, w: number, h: number, cores: Cores, o: { traco: number; alfa: number; escala: number; olho?: Olho }) {
  c.clearRect(0, 0, w, h);
  if (o.alfa <= 0 || o.traco <= 0) return;
  const R = Math.min(w, h) * RAIO;
  const alfa = Math.min(1, o.alfa + roda.brilho * 0.25);
  c.save();
  c.translate(w / 2, h / 2);
  c.scale(o.escala, o.escala);
  c.globalAlpha = alfa;
  c.strokeStyle = cores.ouro;
  c.fillStyle = cores.ouro;
  c.lineWidth = 1.1 / o.escala;
  c.textAlign = "center";
  c.textBaseline = "middle";

  [1, 0.82, 0.5].forEach((k, i) => {
    const p = limitar(o.traco * 1.6 - i * 0.2);
    if (p === 0) return;
    c.beginPath();
    c.arc(0, 0, R * k, -VOLTA / 4, -VOLTA / 4 + VOLTA * p);
    c.stroke();
  });

  // Anel dos signos, que gira devagar.
  c.save();
  c.rotate(roda.giro);
  c.font = `${R * 0.1}px serif`;
  for (let i = 0; i < 12 && o.traco * 14 >= i + 1; i++) {
    c.save();
    c.rotate((i * VOLTA) / 12);
    c.beginPath();
    c.moveTo(0, -R * 0.82);
    c.lineTo(0, -R);
    c.stroke();
    c.rotate(VOLTA / 24);
    c.fillText(SIGNOS[i]!, 0, -R * 0.905);
    c.restore();
  }
  c.restore();

  // Estrela de sete pontas {7/3}, no sentido contrário.
  c.save();
  c.rotate(-roda.giro * 1.6);
  const ponta = (i: number): [number, number] => [Math.cos((i * 3 * VOLTA) / PONTAS - VOLTA / 4) * R * 0.82, Math.sin((i * 3 * VOLTA) / PONTAS - VOLTA / 4) * R * 0.82];
  const lados = Math.max(0, Math.min(PONTAS, (o.traco - 0.3) * 12));
  if (lados > 0) {
    c.beginPath();
    c.moveTo(...ponta(0));
    for (let i = 0; i < lados; i++) {
      const [ax, ay] = ponta(i);
      const [bx, by] = ponta(i + 1);
      const f = Math.min(1, lados - i);
      c.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f);
    }
    c.stroke();
    for (let i = 0; i < PONTAS; i++) {
      const acesa = i < roda.acesas;
      const [x, y] = ponta(i);
      c.globalAlpha = acesa ? 1 : alfa;
      c.fillStyle = acesa ? cores.claro : cores.apagado;
      c.beginPath();
      c.arc(x, y, (acesa ? 4.5 : 2) / Math.sqrt(o.escala), 0, VOLTA);
      c.fill();
    }
  }
  c.restore();

  c.restore();
  if (o.olho) {
    c.save();
    c.translate(w / 2, h / 2);
    desenharOlho(c, (R * 0.46) / 100, cores, { ...o.olho, alfa: o.olho.alfa * limitar(o.traco * 2 - 0.4) });
    c.restore();
  }
}

/** Chuva de hieróglifos: em cada coluna caem gotas de ponta clara, que deixam um rastro dourado que se apaga. */
export function criarChuva(w: number, h: number) {
  const passo = w < 640 ? 22 : 26;
  const formas = GLIFOS.map((g) => new Path2D(g.d));
  const k = (passo * 0.8) / 100;
  const sortear = () => Math.floor(Math.random() * formas.length);
  const nova = (y: number) => ({ y, v: 200 + Math.random() * 300, forma: sortear() });
  const colunas = Math.ceil(w / passo);
  // Duas gotas por coluna, já espalhadas pela altura: a tela enche logo no primeiro segundo.
  const gotas = Array.from({ length: colunas * 2 }, (_, i) => ({ coluna: i % colunas, ...nova((Math.random() * 1.5 - 0.7) * h) }));
  let apagar = 0;

  return function chover(c: CanvasRenderingContext2D, dt: number, forca: number, cores: Cores) {
    // Em passos de pelo menos 40 ms: apagões fracos demais deixariam fantasmas (arredondamento do canvas).
    apagar += dt;
    if (apagar >= 0.04) {
      c.globalCompositeOperation = "destination-out";
      c.globalAlpha = 1 - Math.pow(0.1, apagar);
      c.fillRect(0, 0, w, h);
      c.globalCompositeOperation = "source-over";
      apagar = 0;
    }
    if (forca > 0)
      for (const g of gotas) {
        const antes = Math.floor(g.y / passo);
        g.y += g.v * dt;
        const agora = Math.min(Math.floor(g.y / passo), Math.ceil(h / passo));
        for (let l = Math.max(antes, -1); l <= agora && agora > antes; l++) {
          if (l < 0) continue;
          // A ponta é clara; ao descer, a célula de cima vira rastro.
          if (l > antes) g.forma = sortear();
          c.clearRect(g.coluna * passo, (l - 0.5) * passo, passo, passo);
          c.save();
          c.globalAlpha = forca * (l === agora ? 1 : 0.75);
          c.fillStyle = l === agora ? cores.claro : cores.ouro;
          c.translate((g.coluna + 0.5) * passo, l * passo);
          c.scale(k, k);
          c.fill(formas[g.forma]!);
          c.restore();
        }
        if (g.y > h + passo) Object.assign(g, nova(-Math.random() * h * 0.4));
      }
    c.globalAlpha = 1;
  };
}
