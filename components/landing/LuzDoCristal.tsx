"use client";

import { useEffect } from "react";

const BORDA = 30;
const FORCA = 46;

/** Mapa de refração de uma lente de cantos redondos: neutro no miolo, desvio crescente perto da borda. */
function mapaDaLente(w: number, h: number, raio: number): string {
  const c = document.createElement("canvas");
  const [cw, ch] = [Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(h / 2))];
  c.width = cw;
  c.height = ch;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(cw, ch);
  const r = Math.min(raio, w / 2, h / 2);
  for (let y = 0; y < ch; y++) {
    for (let x = 0; x < cw; x++) {
      const dx = ((x + 0.5) * w) / cw - w / 2;
      const dy = ((y + 0.5) * h) / ch - h / 2;
      const qx = Math.abs(dx) - (w / 2 - r);
      const qy = Math.abs(dy) - (h / 2 - r);
      const canto = qx > 0 && qy > 0;
      const dentro = canto ? r - Math.hypot(qx, qy) : Math.min(r - qx, r - qy);
      const m = dentro >= BORDA ? 0 : (1 - Math.max(0, dentro) / BORDA) ** 2;
      const n = canto ? Math.hypot(qx, qy) || 1 : 1;
      const nx = canto ? qx / n : qx > qy ? 1 : 0;
      const ny = canto ? qy / n : qx > qy ? 0 : 1;
      const i = (y * cw + x) * 4;
      img.data[i] = 128 - Math.sign(dx) * nx * m * 127;
      img.data[i + 1] = 128 - Math.sign(dy) * ny * m * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}

/** Só os navegadores Chromium aplicam filtro SVG no fundo do vidro. Nos outros, fica o vidro do CSS. */
const refrata = () => Boolean((navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands.some((b) => b.brand === "Chromium"));

/** O brilho do cristal segue o ponteiro e a borda das peças `data-lente` entorta o que passa atrás. */
export function LuzDoCristal() {
  useEffect(() => {
    let quadro = 0;
    const mover = (e: PointerEvent) => {
      const peca = (e.target as Element | null)?.closest?.<HTMLElement>(".cristal");
      if (!peca || quadro) return;
      quadro = requestAnimationFrame(() => {
        quadro = 0;
        const c = peca.getBoundingClientRect();
        peca.style.setProperty("--lx", `${(((e.clientX - c.left) / c.width) * 100).toFixed(1)}%`);
        peca.style.setProperty("--ly", `${(((e.clientY - c.top) / c.height) * 100).toFixed(1)}%`);
      });
    };
    document.addEventListener("pointermove", mover, { passive: true });
    return () => {
      document.removeEventListener("pointermove", mover);
      cancelAnimationFrame(quadro);
    };
  }, []);

  useEffect(() => {
    if (!refrata()) return;
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("style", "position:absolute;width:0;height:0");
    document.body.append(svg);
    const montar = (el: HTMLElement, id: string) => {
      const [w, h] = [el.offsetWidth, el.offsetHeight];
      if (!w || !h) return;
      const raio = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
      svg.querySelector(`#${id}`)?.remove();
      const f = document.createElementNS(NS, "filter");
      for (const [k, v] of Object.entries({ id, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" })) f.setAttribute(k, String(v));
      const mapa = document.createElementNS(NS, "feImage");
      for (const [k, v] of Object.entries({ href: mapaDaLente(w, h, raio), x: 0, y: 0, width: w, height: h, preserveAspectRatio: "none", result: "m" })) mapa.setAttribute(k, String(v));
      const desvio = document.createElementNS(NS, "feDisplacementMap");
      for (const [k, v] of Object.entries({ in: "SourceGraphic", in2: "m", scale: FORCA, xChannelSelector: "R", yChannelSelector: "G" })) desvio.setAttribute(k, String(v));
      f.append(mapa, desvio);
      svg.append(f);
      el.style.setProperty("--lente", `url(#${id})`);
      el.dataset.lente = "pronta";
    };
    const pecas = [...document.querySelectorAll<HTMLElement>(".landing [data-lente]")];
    const o = new ResizeObserver((es) => es.forEach((e) => montar(e.target as HTMLElement, `lente-${pecas.indexOf(e.target as HTMLElement)}`)));
    pecas.forEach((p) => o.observe(p));
    return () => {
      o.disconnect();
      svg.remove();
      pecas.forEach((p) => { p.style.removeProperty("--lente"); p.dataset.lente = ""; });
    };
  }, []);

  return null;
}
