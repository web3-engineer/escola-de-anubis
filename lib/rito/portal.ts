import { ajustar, lerCores } from "./cena";

/**
 * A passagem entre os dois mundos do rito, o dos cartões e o do céu.
 * Ida: o cartão se desfaz em pó de ouro (como o Olho de Hórus na abertura), o pó gira até formar um anel, e o anel se abre.
 * Volta: o céu se recolhe no anel, e o pó dele forma o cartão seguinte.
 * Vive fora do React porque começa num cartão de uma página e termina no céu de outra: no meio, o anel espera o servidor.
 */

const limitar = (v: number) => Math.max(0, Math.min(1, v));
const suave = (v: number) => v * v * (3 - 2 * v);

/** Segundos até o pó virar anel; o instante em que ele pode se abrir; quanto leva abrindo; e a volta inteira. */
export const JUNTA = 1.7;
export const PRONTO = 2;
export const ABRE = 1.5;
export const VOLTA = 2.6;
const FECHA = 1.2;
/** Quanto do tempo cada grão leva voando; o resto é a espera até a borda chegar nele (o mesmo do Olho). */
const VOO = 0.55;
/** Servidor mudo: o anel não gira para sempre. */
const DESISTE = 40;

/** Ida: `desfeito` leva o cartão embora, `janela` e `anel` são raios em px, `aberto` vai a 1 quando o céu toma a tela. */
export function quadroDaIda(t: number, abrindoDesde: number | null, raio: number, tudo: number) {
  const k = abrindoDesde === null ? 0 : limitar((t - abrindoDesde) / ABRE);
  const cresce = k ** 2.6;
  return {
    desfeito: limitar(t / JUNTA),
    presenca: suave(limitar((t - 0.6) / 1)),
    anel: raio + (tudo - raio) * cresce,
    janela: k > 0 ? raio + (tudo - raio) * cresce : raio * suave(limitar((t - 0.9) / 1)),
    aberto: k,
  };
}

/** Volta: o anel vem de fora da tela até o centro, e dele sai o cartão. */
export function quadroDaVolta(t: number, raio: number, tudo: number) {
  const vem = 1 - (1 - limitar(t / FECHA)) ** 2.6;
  const forma = limitar((t - FECHA) / (VOLTA - FECHA));
  return {
    formado: forma,
    presenca: Math.min(suave(limitar(t / 0.5)), 1 - suave(limitar((forma - 0.35) / 0.5))),
    anel: tudo + (raio - tudo) * vem,
    janela: (tudo + (raio - tudo) * vem) * (1 - suave(limitar(forma / 0.6))),
  };
}

type Caixa = { x: number; y: number; w: number; h: number };
type Grao = { r: number; a: number; parte: number; fora: number; desvio: number; gira: number; tam: number; claro: boolean; px: number; py: number };

/** Os grãos moram no cartão; `r` e `a` são a posição deles vista do centro do portal. */
function criarGraos(q: Caixa, cx: number, cy: number): Grao[] {
  const n = Math.round(Math.min(1300, Math.max(600, (q.w * q.h) / 130)));
  return Array.from({ length: n }, () => {
    // Um terço nasce na moldura: é o contorno do cartão que a gente vê se soltar.
    const borda = Math.random() < 0.34;
    const [u, v] = [Math.random(), Math.random()];
    const [bx, by] = borda ? (Math.random() < 0.5 ? [u, Math.round(v)] : [Math.round(u), v]) : [u, v];
    const [x, y] = [q.x + bx * q.w - cx, q.y + by * q.h - cy];
    return { r: Math.hypot(x, y), a: Math.atan2(y, x), parte: bx * (1 - VOO), fora: 20 + Math.random() * 80, desvio: (Math.random() + Math.random() + Math.random() - 1.5) * 16, gira: 2.4 + Math.random() * 1.6, tam: 0.7 + Math.random() * 1.5, claro: Math.random() < 0.4, px: NaN, py: NaN };
  });
}

/** O recorte do cartão com a borda irregular em `k` (0 a 1): `resta` guarda o que está à direita dela, ou à esquerda. */
function recorte(k: number, resta: "direita" | "esquerda") {
  const x = -4 + k * 108;
  const borda = Array.from({ length: 25 }, (_, i) => `${(x + Math.sin(i * 12.9) * 2.6).toFixed(2)}% ${(-6 + i * 4.7).toFixed(2)}%`);
  const lado = resta === "direita" ? "112%" : "-12%";
  return `polygon(${lado} -6%, ${borda.join(", ")}, ${lado} 107%)`;
}

/** A tela do pó, por cima de tudo. null quando o aparelho não desenha. */
function criarTela() {
  const caixa = document.createElement("div");
  caixa.className = "portal-rito";
  caixa.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  caixa.append(canvas);
  document.body.append(caixa);
  const c = canvas.getContext("2d");
  if (!c) {
    caixa.remove();
    return null;
  }
  const { w, h } = ajustar(canvas, c);
  const raio = Math.min(w * 0.34, h * 0.2, 190);
  const [cx, cy] = [w / 2, h * 0.46];
  return { caixa, canvas, c, w, h, raio, cx, cy, tudo: Math.hypot(w / 2, h * 0.54) + 60, cores: lerCores() };
}
type Tela = NonNullable<ReturnType<typeof criarTela>>;

/** O escuro em volta, o anel de luz e o pó. `e(g)`: quanto o grão já é do anel (0, está no cartão; 1, no anel); null, não aparece. */
function pintar(tela: Tela, graos: Grao[], t: number, o: { anel: number; presenca: number; aberto: number; e: (g: Grao) => number | null }) {
  const { c, w, h, cx, cy, cores } = tela;
  c.globalAlpha = 1;
  c.clearRect(0, 0, w, h);
  if (o.presenca > 0) {
    c.fillStyle = `rgb(5 2 13 / ${0.62 * o.presenca})`;
    c.beginPath();
    c.rect(0, 0, w, h);
    c.arc(cx, cy, o.anel, 0, Math.PI * 2, true);
    c.fill("evenodd");
    const forca = o.presenca * (1 - o.aberto) ** 0.6;
    const pulso = 1 + 0.1 * Math.sin(t * 5);
    for (const [larg, op, cor] of [[70, 0.07, "#9a5cff"], [38, 0.12, "#9a5cff"], [20, 0.18, cores.luz], [8, 0.4, cores.luz], [2.2, 1, "#fff6dc"]] as const) {
      c.globalAlpha = op * forca;
      c.strokeStyle = cor;
      c.lineWidth = larg * pulso * (1 + 2.5 * o.aberto);
      c.beginPath();
      c.arc(cx, cy, o.anel, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.lineCap = "round";
  for (const g of graos) {
    const e = o.e(g);
    if (e === null) {
      g.px = NaN;
      continue;
    }
    const alvo = o.anel + g.desvio * (1 + 7 * o.aberto);
    const r = g.r + (alvo - g.r) * e + Math.sin(Math.PI * e) * g.fora;
    const a = g.a + g.gira * e + t * 1.5 * e;
    const [x, y] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    c.globalAlpha = (1 - o.aberto) * (0.55 + 0.45 * Math.abs(Math.sin(t * 3 + g.a * 9)));
    c.strokeStyle = o.aberto > 0.25 && !g.claro ? "#d9c3ff" : g.claro ? cores.brasa : cores.luz;
    c.lineWidth = g.tam * (1 + o.aberto) * 1.5;
    c.beginPath();
    // O rastro liga um quadro ao outro: o pó risca em vez de piscar.
    c.moveTo(Number.isNaN(g.px) ? x : x + Math.max(-26, Math.min(26, g.px - x)), Number.isNaN(g.py) ? y : y + Math.max(-26, Math.min(26, g.py - y)));
    c.lineTo(x + 0.01, y);
    c.stroke();
    [g.px, g.py] = [x, y];
  }
  c.globalAlpha = 1;
}

/** O que se vê dentro do anel enquanto o céu ainda não chegou. */
function noite({ c, cx, cy }: Tela, raio: number, t: number, alfa: number) {
  if (raio < 1 || alfa <= 0) return;
  c.save();
  c.globalAlpha = alfa;
  c.beginPath();
  c.arc(cx, cy, raio, 0, Math.PI * 2);
  c.clip();
  const g = c.createRadialGradient(cx, cy, 0, cx, cy, raio);
  g.addColorStop(0, "#3a1468");
  g.addColorStop(0.55, "#170a34");
  g.addColorStop(1, "#05020d");
  c.fillStyle = g;
  c.fillRect(cx - raio, cy - raio, raio * 2, raio * 2);
  c.fillStyle = "#f3e6ff";
  // Estrelas que vêm de encontro a quem olha.
  for (let i = 0; i < 70; i++) {
    const z = (i * 0.6180339 + t * 0.22) % 1;
    const a = i * 2.39996;
    const r = raio * z * z * 1.1;
    c.globalAlpha = alfa * z;
    c.beginPath();
    c.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0.4 + 1.5 * z, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** Um laço de quadros que devolve como pará-lo; `passo` devolve verdadeiro quando acabou. */
function rodar(passo: (t: number) => boolean) {
  let anterior: number | undefined;
  let t = 0;
  let quadro = requestAnimationFrame(function volta(agora) {
    t += Math.min(0.1, (agora - (anterior ?? agora)) / 1000);
    anterior = agora;
    if (!passo(t)) quadro = requestAnimationFrame(volta);
  });
  return () => cancelAnimationFrame(quadro);
}

type Ida = { mundo: HTMLElement | null; tempo: () => number; pedir: (el: HTMLElement) => void; desistir: () => void };
let ida: Ida | null = null;

/** O cartão se desfaz e o anel se forma, girando, até `abrirMundo`. `legenda` aparece se a espera for longa. */
export function desfazerCartao(cartao: HTMLElement | null, legenda?: string) {
  ida?.desistir();
  const tela = criarTela();
  if (!tela) return;
  const { w, h, cx, cy, caixa } = tela;
  const q = cartao?.getBoundingClientRect();
  const visivel: Caixa = q ? { x: q.left, y: Math.max(-20, q.top), w: q.width, h: Math.min(h + 20, q.bottom) - Math.max(-20, q.top) } : { x: w * 0.1, y: h * 0.25, w: w * 0.8, h: h * 0.45 };
  const graos = criarGraos(visivel, cx, cy);
  // Quem se desfaz é um retrato do cartão: a página de baixo pode trocar no meio do caminho.
  let retrato: HTMLElement | undefined;
  if (cartao && q) {
    retrato = cartao.cloneNode(true) as HTMLElement;
    const campos = cartao.querySelectorAll("input");
    retrato.querySelectorAll("input").forEach((i, n) => (i.value = campos[n]!.value));
    [retrato, ...retrato.querySelectorAll<HTMLElement>("[id]")].forEach((e) => e.removeAttribute("id"));
    retrato.classList.remove("rito-cartao", "cartao-nasce");
    retrato.inert = true;
    Object.assign(retrato.style, { position: "fixed", left: `${q.left}px`, top: `${q.top}px`, width: `${q.width}px`, height: `${q.height}px`, maxWidth: "none", margin: "0", opacity: "1", filter: "none", transform: "none" });
    caixa.prepend(retrato);
    cartao.style.visibility = "hidden";
  }
  if (legenda) {
    const p = document.createElement("p");
    p.textContent = legenda;
    p.className = "portal-legenda brota";
    p.style.top = `${cy + tela.raio + 44}px`;
    caixa.append(p);
  }
  let abrindoDesde: number | null = null;
  let chegou = 0;
  let agora = 0;
  const encerrar = () => {
    parar();
    caixa.remove();
    if (cartao) cartao.style.visibility = "";
    if (esta.mundo) esta.mundo.style.clipPath = "";
    if (ida === esta) ida = null;
  };
  const esta: Ida = {
    mundo: null,
    tempo: () => agora,
    pedir(el) {
      if (!esta.mundo) chegou = agora;
      esta.mundo = el;
      abrindoDesde ??= Math.max(PRONTO, agora + 0.35);
      el.style.clipPath = `circle(0px at ${cx}px ${cy}px)`;
      caixa.dataset.abrindo = "";
    },
    desistir: encerrar,
  };
  ida = esta;
  const parar = rodar((t) => {
    agora = t;
    const k = quadroDaIda(t, abrindoDesde, tela.raio, tela.tudo);
    if (retrato) {
      const borda = k.desfeito / (1 - VOO);
      if (borda < 1.05) retrato.style.clipPath = recorte(borda, "direita");
      else retrato.style.display = "none";
    }
    if (esta.mundo) esta.mundo.style.clipPath = `circle(${k.janela.toFixed(1)}px at ${cx}px ${cy}px)`;
    pintar(tela, graos, t, { ...k, e: (g) => (k.desfeito <= g.parte ? null : suave(limitar((k.desfeito - g.parte) / VOO))) });
    tela.c.globalCompositeOperation = "destination-over";
    noite(tela, k.janela, t, esta.mundo ? 1 - suave(limitar((t - chegou) / 0.8)) : 1);
    tela.c.globalCompositeOperation = "source-over";
    if (k.aberto < 1 && (esta.mundo || t < DESISTE)) return false;
    encerrar();
    return true;
  });
}

/** O outro mundo (tela cheia) aparece pelo anel, que se abre até tomar tudo. Devolve em quantos segundos ele começa a se abrir. */
export function abrirMundo(el: HTMLElement): number {
  if (!ida) desfazerCartao(null);
  if (!ida) return 0; // sem canvas, o céu só aparece
  ida.pedir(el);
  return Math.max(0, PRONTO - ida.tempo());
}

/** O caminho não se abriu (o servidor recusou): o cartão volta inteiro. */
export const recuar = () => ida?.desistir();

/** O mundo se recolhe no anel e o pó forma o cartão que já espera embaixo. Devolve como interromper. */
export function fecharMundo(el: HTMLElement, acharCartao: () => HTMLElement | null, aoFim: () => void) {
  recuar();
  const tela = criarTela();
  if (!tela) {
    el.style.opacity = "0"; // .ceu-cena esmaece sozinho
    const t = setTimeout(aoFim, 1400);
    return () => clearTimeout(t);
  }
  const { h, cx, cy, caixa } = tela;
  let graos: Grao[] | undefined;
  let cartao: HTMLElement | null = null;
  const limpar = () => {
    parar();
    caixa.remove();
    if (cartao) cartao.style.clipPath = "";
  };
  const parar = rodar((t) => {
    const k = quadroDaVolta(t, tela.raio, tela.tudo);
    cartao ??= acharCartao();
    if (cartao) cartao.style.clipPath = k.formado < 1 ? recorte((k.formado - VOO * 0.8) / (1 - VOO * 0.8), "esquerda") : "";
    if (!graos || (k.formado > 0 && !caixa.dataset.formando)) {
      // Medido quando o cartão vai se formar: até ali ele ainda estava chegando ao seu lugar.
      const q = cartao?.getBoundingClientRect();
      const novos = criarGraos(q ? { x: q.left, y: Math.max(0, q.top), w: q.width, h: Math.min(h, q.bottom) - Math.max(0, q.top) } : { x: 0, y: 0, w: tela.w, h }, cx, cy);
      graos = novos;
      if (k.formado > 0) caixa.dataset.formando = "";
    }
    el.style.clipPath = `circle(${k.janela.toFixed(1)}px at ${cx}px ${cy}px)`;
    pintar(tela, graos, t, { ...k, aberto: 0, e: (g) => (k.formado >= g.parte + VOO ? null : 1 - suave(limitar((k.formado - g.parte) / VOO))) });
    if (t < VOLTA) return false;
    limpar();
    aoFim();
    return true;
  });
  return limpar;
}
