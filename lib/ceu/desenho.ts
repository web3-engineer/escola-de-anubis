import { LINHAS } from "./catalogo";
import type { Ceu, Corpo, Estrela } from "./momento";
import { NOMES } from "./nomes";
import { aplicar, direcao, escalar, girar, projetar, type M3, type V3 } from "./projecao";

type Ponto = [x: number, y: number];
type Trecho = { a: V3; b: V3 };
/** Uma constelação pronta para se desenhar: `vez` (0 a 1) é quando ela começa; as `principais` são mais fortes e têm nome. */
export type Figura = { nome: string; trechos: Trecho[]; vez: number; principal: boolean; nomeada: boolean; /** Onde o nome coube na primeira vez: dali não sai mais. */ rotulo?: { v: V3; dy: number } };

const limitar = (v: number) => Math.max(0, Math.min(1, v));
export const LILAS = "206 178 255";
/** Que fração do tempo das linhas uma constelação leva para se riscar. */
export const DURA = 0.42;

/** As constelações que estavam no campo de visão, do centro para fora; as mais claras ganham destaque. */
export function figurasNoCampo(ceu: Ceu, estrelas: Estrela[], olhar: M3, mx: number, my: number): Figura[] {
  const claras = estrelas.filter((e) => e.mag < 3.4);
  const lista = Object.entries(LINHAS).flatMap(([sigla, tracos]) => {
    const trechos: Trecho[] = [];
    for (const t of tracos) for (let i = 0; i + 3 < t.length; i += 2) trechos.push({ a: direcao(t[i]!, t[i + 1]!), b: direcao(t[i + 2]!, t[i + 3]!) });
    const vistos = trechos.flatMap(({ a, b }) => [a, b]).filter((v) => {
      const p = projetar(aplicar(olhar, v));
      return p && aplicar(ceu.horizonte, v)[2] > 0.06 && Math.abs(p[0]) < mx * 0.94 && Math.abs(p[1]) < my * 0.94;
    });
    if (vistos.length < 2) return [];
    const inteira = vistos.length / (trechos.length * 2);
    const soma = vistos.reduce((s, v) => [s[0] + v[0], s[1] + v[1], s[2] + v[2]] as const, [0, 0, 0] as V3);
    const n = Math.hypot(...soma);
    const centro: V3 = [soma[0] / n, soma[1] / n, soma[2] / n];
    const [x, y] = projetar(aplicar(olhar, centro))!;
    const longe = Math.max(Math.abs(x) / mx, Math.abs(y) / my);
    const brilho = claras.reduce((s, e) => s + (vistos.some((v) => escalar(v, e.v) > 0.99998) ? 3.8 - e.mag : 0), 0);
    return [{ nome: NOMES[sigla] ?? "", trechos, centro, longe, nota: brilho * inteira * (1 - 0.45 * longe) }];
  });
  const fortes = [...lista].sort((a, b) => b.nota - a.nota);
  const destaque = new Set(fortes.slice(0, mx > my ? 9 : 6));
  const comNome = new Set(fortes.slice(0, mx > my ? 7 : 4));
  return lista
    .sort((a, b) => Number(destaque.has(b)) - Number(destaque.has(a)) || a.longe - b.longe)
    .map((f, i, todas) => ({ nome: f.nome, trechos: f.trechos, vez: (i / todas.length) * (1 - DURA), principal: destaque.has(f), nomeada: comNome.has(f) }));
}

export type QuadroTraco = { olhar: M3; horizonte: M3; w: number; h: number; meia: readonly [number, number]; linhas: number; corpos: number; fonte: string };

/** As estrelas em 2D, para aparelhos sem WebGL. */
export function desenharEstrelas(c: CanvasRenderingContext2D, q: QuadroTraco, estrelas: Estrela[], giro: number, luz: number, comChao = true) {
  c.fillStyle = "#f0e6ff";
  for (const e of estrelas) {
    if (e.mag > 5) break; // vêm das mais claras para as mais fracas
    const v = girar(e.v, giro);
    const p = projetar(aplicar(q.olhar, v));
    if (!p || (comChao && aplicar(q.horizonte, v)[2] < 0)) continue;
    c.globalAlpha = luz * limitar(1.1 - e.mag * 0.16);
    c.beginPath();
    c.arc(q.w * (0.5 + (0.5 * p[0]) / q.meia[0]), q.h * (0.5 - (0.5 * p[1]) / q.meia[1]), Math.max(0.6, 2.6 - e.mag * 0.4), 0, Math.PI * 2);
    c.fill();
  }
  c.globalAlpha = 1;
}

/** Por cima das estrelas: as linhas que se desenham como à mão, os nomes, a Lua com a sua fase, o Sol e os planetas. */
export function desenharTracos(c: CanvasRenderingContext2D, q: QuadroTraco, figuras: Figura[], corpos: Corpo[]) {
  const tela = (v: V3): Ponto | null => {
    const p = projetar(aplicar(q.olhar, v));
    return p && [q.w * (0.5 + (0.5 * p[0]) / q.meia[0]), q.h * (0.5 - (0.5 * p[1]) / q.meia[1])];
  };
  /** Embaixo mora a legenda: ali os traços se recolhem. */
  const livre = (p: Ponto) => 1 - 0.85 * limitar((p[1] / q.h - 0.7) / 0.08);
  const acima = (v: V3) => limitar((aplicar(q.horizonte, v)[2] - 0.01) / 0.09);
  c.lineCap = "round";

  for (const f of figuras) {
    const p = limitar((q.linhas - f.vez) / DURA);
    if (p === 0) continue;
    const forca = f.principal ? 1 : 0.34;
    const anda = (1 - (1 - p) ** 2) * f.trechos.length;
    f.trechos.forEach((t, i) => {
      const k = limitar(anda - i);
      const alto = Math.min(acima(t.a), acima(t.b));
      if (k === 0 || alto === 0) return;
      const [a, b] = [tela(t.a), tela(t.b)];
      if (!a || !b) return;
      const ate: Ponto = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      for (const [larg, alfa] of [[5, 0.13], [1.15, 0.72]] as const) {
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...ate);
        c.lineWidth = larg;
        c.strokeStyle = `rgb(${LILAS} / ${alfa * forca * alto * livre(ate)})`;
        c.stroke();
      }
      if (k < 1) brilho(c, ate, f.principal ? 13 : 7, "255 240 214", 0.95 * alto * livre(ate));
    });
  }

  const ocupados: { x: number; y: number; m: number }[] = [];
  /** Escreve se houver lugar; devolve se conseguiu. */
  const escrever = (texto: string, x: number, y: number, tam: number, cor: string) => {
    c.font = `${tam}px ${q.fonte}`;
    c.letterSpacing = "0.08em";
    const m = c.measureText(texto).width / 2;
    const cx = Math.max(m + 14, Math.min(q.w - m - 14, x));
    if (y > q.h * 0.775 || y < 26 || ocupados.some((o) => Math.abs(o.y - y) < 21 && Math.abs(o.x - cx) < o.m + m + 10)) return false;
    ocupados.push({ x: cx, y, m });
    c.textAlign = "center";
    c.shadowColor = "rgb(8 3 20 / .9)";
    c.shadowBlur = 6;
    c.fillStyle = cor;
    c.fillText(texto, cx, y);
    c.shadowBlur = 0;
    return true;
  };

  if (q.corpos > 0) {
    const sol = corpos.find((o) => o.nome === "Sol");
    // Ninguém escreve por cima da Lua ou de um planeta.
    for (const o of corpos) {
      const p = tela(o.v);
      if (p && acima(o.v) > 0) ocupados.push({ x: p[0], y: p[1], m: 6 });
    }
    for (const o of [...corpos].sort((a, b) => b.peso - a.peso)) {
      const p = tela(o.v);
      const alto = acima(o.v) * q.corpos;
      if (!p || alto === 0 || p[0] < -40 || p[0] > q.w + 40 || p[1] < -40 || p[1] > q.h + 40) continue;
      let r = 5;
      if (o.nome === "Lua") {
        r = 13;
        brilho(c, p, 70, "214 196 255", (0.15 + 0.4 * o.luz) * alto);
        lua(c, p, r, o.luz, sol ? rumo(aplicar(q.olhar, o.v), aplicar(q.olhar, sol.v)) : 0, alto);
      } else if (o.nome === "Sol") {
        r = 16;
        brilho(c, p, 120, "255 190 96", 0.6 * alto);
        brilho(c, p, 30, "255 244 214", alto);
      } else {
        brilho(c, p, 20, COR_PLANETA[o.nome]!, 0.75 * alto);
        brilho(c, p, 6, "255 250 240", alto);
      }
      if (p[0] < 0 || p[0] > q.w || p[1] < 0 || p[1] > q.h) continue;
      const cor = `rgb(255 226 170 / ${0.95 * alto})`;
      if (!escrever(o.nome, p[0], p[1] + r + 17, 13, cor)) escrever(o.nome, p[0], p[1] - r - 17, 13, cor);
    }
  }
  for (const f of figuras) {
    const nome = f.nomeada ? limitar((q.linhas - f.vez - DURA * 0.7) / 0.2) : 0;
    if (nome === 0) continue;
    const cor = `rgb(${LILAS} / ${0.9 * nome})`;
    const por = (l: { v: V3; dy: number }) => {
      const p = tela(l.v);
      return !!p && escrever(f.nome, p[0], p[1] + l.dy, 14, cor);
    };
    if (f.rotulo) {
      por(f.rotulo);
      continue;
    }
    // Junto da ponta mais baixa da própria figura, para não parecer o nome da vizinha; sem lugar ali, na mais alta.
    const pontas = f.trechos
      .flatMap((t) => [t.a, t.b])
      .flatMap((v) => {
        const p = tela(v);
        return p && p[0] > 12 && p[0] < q.w - 12 && p[1] > 12 && p[1] < q.h * 0.73 ? [{ v, y: p[1] }] : [];
      })
      .sort((a, b) => b.y - a.y);
    if (!pontas.length) continue;
    f.rotulo = [{ v: pontas[0]!.v, dy: 25 }, { v: pontas.at(-1)!.v, dy: -15 }].find(por);
  }
}

const COR_PLANETA: Record<string, string> = { Mercúrio: "214 206 196", Vênus: "255 240 206", Marte: "255 128 84", Júpiter: "255 214 160", Saturno: "240 206 132" };

export function brilho(c: CanvasRenderingContext2D, [x, y]: Ponto, r: number, cor: string, alfa: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgb(${cor} / ${alfa})`);
  g.addColorStop(0.3, `rgb(${cor} / ${alfa * 0.36})`);
  g.addColorStop(1, `rgb(${cor} / 0)`);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

/** Ângulo na tela em que se sai de `de` rumo a `para` pelo céu. */
function rumo(de: V3, para: V3) {
  const k = escalar(de, para);
  return Math.atan2(-(para[1] - de[1] * k), para[0] - de[0] * k);
}

/** A Lua com a fase daquele dia: o lado claro aponta para onde estava o Sol. */
export function lua(c: CanvasRenderingContext2D, [x, y]: Ponto, r: number, luz: number, angulo: number, alfa: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angulo);
  c.globalAlpha = alfa;
  c.fillStyle = "#2a2140";
  c.beginPath();
  c.arc(0, 0, r, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = "#fbf4e4";
  c.beginPath();
  c.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  c.ellipse(0, 0, r * Math.abs(1 - 2 * luz), r, 0, Math.PI / 2, -Math.PI / 2, luz < 0.5);
  c.fill();
  c.restore();
}
