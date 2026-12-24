"use client";

import { useEffect, type RefObject } from "react";
import { ACENDE, letra, ondaViva, passo, vontade, type Letra, type Onda } from "@/lib/ondas/fisica";

const FOLGA = 60; // px em volta do parágrafo, para as letras terem para onde ir
const MAX_PARAGRAFOS = 6;

/** Um parágrafo em movimento: um desenho por cima, letra por letra no mesmo lugar, com o texto de verdade invisível embaixo. */
type Agua = { p: HTMLElement; tela: HTMLCanvasElement; ctx: CanvasRenderingContext2D; letras: Letra[]; cor: string; dpr: number; mexe: boolean };

function molhar(p: HTMLElement): Agua | null {
  const caixa = p.getBoundingClientRect();
  if (!caixa.width || caixa.height > 2600) return null;
  const estilo = getComputedStyle(p);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const tela = document.createElement("canvas");
  const ctx = tela.getContext("2d");
  if (!ctx) return null;
  tela.width = Math.round((caixa.width + FOLGA * 2) * dpr);
  tela.height = Math.round((caixa.height + FOLGA * 2) * dpr);
  tela.setAttribute("aria-hidden", "true");
  tela.style.cssText = `position:absolute;left:${p.offsetLeft - FOLGA}px;top:${p.offsetTop - FOLGA}px;width:${caixa.width + FOLGA * 2}px;height:${caixa.height + FOLGA * 2}px;pointer-events:none;z-index:1`;
  const fonte = `${estilo.fontStyle} ${estilo.fontWeight} ${estilo.fontSize} ${estilo.fontFamily}`;
  ctx.font = fonte;
  const m = ctx.measureText("Ág");
  const letras: Letra[] = [];
  const faixa = document.createRange();
  const andar = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  for (let no = andar.nextNode() as Text | null; no; no = andar.nextNode() as Text | null) {
    const t = no.data;
    let anterior: Letra | null = null;
    for (let i = 0; i < t.length; ) {
      const c = String.fromCodePoint(t.codePointAt(i)!);
      faixa.setStart(no, i);
      faixa.setEnd(no, i + c.length);
      i += c.length;
      if (!c.trim()) {
        anterior = null;
        continue;
      }
      // Em volta de uma quebra com hífen a letra vem com dois retângulos, o dela e o do hífen. O dela é o de baixo; na
      // mesma linha, o primeiro.
      const rs = faixa.getClientRects();
      const fim = rs[rs.length - 1];
      const r = fim && fim.top > rs[0]!.top + 4 ? fim : rs[0];
      if (!r) continue;
      const alto = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent);
      const a = letra(c, r.left - caixa.left, r.top - caixa.top + m.fontBoundingBoxAscent * alto, r.width);
      // Palavra partida pelo navegador no fim da linha: o hífen não está no texto, mas está na página.
      if (anterior && a.y > anterior.y + 4 && /\p{L}/u.test(c) && /\p{L}/u.test(anterior.c)) letras.push(letra("-", anterior.x + anterior.l, anterior.y, anterior.l / 2));
      letras.push(a);
      anterior = a;
    }
  }
  if (!letras.length) return null;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.font = fonte;
  const cor = estilo.color;
  ctx.fillStyle = cor;
  p.after(tela);
  p.style.setProperty("-webkit-text-fill-color", "transparent");
  return { p, tela, ctx, letras, cor, dpr, mexe: true };
}
function secar(a: Agua) {
  a.p.style.removeProperty("-webkit-text-fill-color");
  a.tela.remove();
}
function desenhar(a: Agua) {
  const { ctx, dpr } = a;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, a.tela.width, a.tela.height);
  for (const l of a.letras) {
    const x = FOLGA + l.x + l.dx;
    const y = FOLGA + l.y + l.dy;
    if (Math.abs(l.g) < 0.004) {
      ctx.setTransform(dpr, 0, 0, dpr, x * dpr, y * dpr);
      ctx.fillText(l.c, 0, 0);
    } else {
      const s = Math.sin(l.g) * dpr;
      const c = Math.cos(l.g) * dpr;
      ctx.setTransform(c, s, -s, c, (x + l.l / 2) * dpr, y * dpr);
      ctx.fillText(l.c, -l.l / 2, 0);
    }
  }
}

/**
 * Quem fica tocando a página faz as letras ondularem sob o dedo. O texto continua o mesmo: rolar, selecionar, ouvir e o
 * leitor de tela não mudam. Só no toque, e nunca para quem pediu menos movimento.
 */
export function useOndas(raiz: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = raiz.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let querer = 0;
    let ultimo = 0;
    let dedo: { x: number; y: number; vx: number; vy: number; t: number } | null = null;
    let ondas: Onda[] = [];
    let desde = { x: 0, y: 0 };
    let quadro = 0;
    let antes = 0;
    const molhados = new Map<HTMLElement, Agua>();
    const agora = () => performance.now() / 1000;

    /** Os parágrafos à vista perto do dedo entram na água. */
    const alcancar = (x: number, y: number) => {
      const perto = [...el.querySelectorAll<HTMLElement>("[data-texto]")]
        .map((p) => ({ p, r: p.getBoundingClientRect() }))
        .filter(({ r }) => r.bottom > -40 && r.top < window.innerHeight + 40 && r.right > x - 600)
        .sort((a, b) => Math.max(a.r.top - y, y - a.r.bottom, 0) - Math.max(b.r.top - y, y - b.r.bottom, 0));
      for (const { p } of perto) {
        if (molhados.size >= MAX_PARAGRAFOS) break;
        if (molhados.has(p)) continue;
        const a = molhar(p);
        if (a) molhados.set(p, a);
      }
    };
    const animar = () => {
      const t = agora();
      const dt = Math.min(1 / 30, t - antes || 1 / 60);
      antes = t;
      ondas = ondas.filter((o) => ondaViva(o, t));
      if (dedo && t - dedo.t > 0.08) dedo.vx = dedo.vy = 0;
      const forca = Math.min(1, Math.max(0, vontade.resta(querer, t - ultimo) - ACENDE * 0.6) * 1.4);
      for (const a of molhados.values()) {
        const r = a.p.getBoundingClientRect();
        if (!a.p.isConnected || r.bottom < -300 || r.top > window.innerHeight + 300) {
          secar(a);
          molhados.delete(a.p);
          continue;
        }
        const locais = ondas.map((o) => ({ ...o, x: o.x - r.left, y: o.y - r.top - window.scrollY }));
        const mexe = passo(a.letras, locais, dedo && forca ? { x: dedo.x - r.left, y: dedo.y - r.top, vx: dedo.vx, vy: dedo.vy, forca } : null, t, dt);
        if (mexe || a.mexe) desenhar(a);
        a.mexe = mexe;
      }
      const parado = !dedo && ondas.length === 0 && [...molhados.values()].every((a) => !a.mexe);
      if (parado || molhados.size === 0) {
        molhados.forEach(secar);
        molhados.clear();
        quadro = 0;
        return;
      }
      quadro = requestAnimationFrame(animar);
    };
    const soltarOnda = (x: number, y: number) => {
      const t = agora();
      desde = { x, y };
      // As ondas guardam o lugar na página, para acompanhar a rolagem.
      ondas = [...ondas.slice(-6), { x, y: y + window.scrollY, t, forca: Math.min(1, 0.45 + (querer - ACENDE) * 0.5) }];
      alcancar(x, y);
      if (!quadro) {
        antes = t;
        quadro = requestAnimationFrame(animar);
      }
    };

    const comecou = (e: TouchEvent) => {
      const alvo = e.target as Element;
      const d = e.touches[0]!;
      if (e.touches.length > 1 || alvo.closest("a, button, input, textarea") || !window.getSelection()?.isCollapsed) return void (dedo = null);
      const t = agora();
      querer = vontade.resta(querer, t - ultimo) + vontade.toque;
      ultimo = t;
      dedo = { x: d.clientX, y: d.clientY, vx: 0, vy: 0, t };
      if (querer >= ACENDE) soltarOnda(d.clientX, d.clientY);
    };
    const moveu = (e: TouchEvent) => {
      const d = e.touches[0]!;
      if (!dedo || e.touches.length > 1) return;
      const t = agora();
      const dx = d.clientX - dedo.x;
      const dy = d.clientY - dedo.y;
      querer = Math.min(2.4, vontade.resta(querer, t - ultimo) + vontade.arrasto(dx, dy));
      ultimo = t;
      const dt = Math.max(0.008, t - dedo.t);
      dedo = { x: d.clientX, y: d.clientY, vx: Math.max(-900, Math.min(900, dx / dt)), vy: Math.max(-900, Math.min(900, dy / dt)), t };
      if (querer >= ACENDE && (!quadro || Math.hypot(d.clientX - desde.x, d.clientY - desde.y) > 90)) soltarOnda(d.clientX, d.clientY);
    };
    const acabou = () => void (dedo = null);

    const o = { passive: true } as const;
    el.addEventListener("touchstart", comecou, o);
    el.addEventListener("touchmove", moveu, o);
    el.addEventListener("touchend", acabou, o);
    el.addEventListener("touchcancel", acabou, o);
    // Letra maior, tela virada: o desenho não vale mais.
    const refazer = () => {
      molhados.forEach(secar);
      molhados.clear();
    };
    window.addEventListener("resize", refazer);
    window.addEventListener("anubis:letra", refazer);
    return () => {
      cancelAnimationFrame(quadro);
      refazer();
      window.removeEventListener("resize", refazer);
      window.removeEventListener("anubis:letra", refazer);
      el.removeEventListener("touchstart", comecou);
      el.removeEventListener("touchmove", moveu);
      el.removeEventListener("touchend", acabou);
      el.removeEventListener("touchcancel", acabou);
    };
  }, [raiz]);
}
