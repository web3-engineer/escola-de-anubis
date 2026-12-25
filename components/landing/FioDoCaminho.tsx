"use client";

import { useEffect } from "react";
import { aceso, alcance, CHEGADA, fioDoCaminho, INICIO, type Caixa } from "@/lib/landing/fio";

/** O pedaço do fio que mora em cada cartão. O desenho é feito no navegador, com o tamanho real (FioDoCaminho). */
export function Fio({ primeiro = false }: { primeiro?: boolean }) {
  return (
    <svg aria-hidden className="fio">
      {primeiro && <circle className="fio-ponta" cx={INICIO.x} cy={INICIO.y} r="4" />}
      {["entrada", "borda"].map((t) => <g key={t} data-trecho={t}><path className="fio-halo" pathLength={1} /><path className="fio-luz" pathLength={1} /></g>)}
      <path data-trecho="borda" className="fio-corre" pathLength={1} />
    </svg>
  );
}

/** Quanto o fio anda por segundo: um cartão e pouco. */
const RITMO = 1.05;

/** O fio que liga os cartões de `.caminho-fio`: desce do título, corre pela borda de cada um e os deixa acesos. */
export function FioDoCaminho() {
  useEffect(() => {
    const lista = document.querySelector<HTMLElement>(".caminho-fio");
    if (!lista) return;
    const cartoes = [...lista.children] as HTMLElement[];
    const calmo = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tudo = cartoes.length * (1 + CHEGADA);
    let caixas: Caixa[] = [];
    let p = calmo ? tudo : 0;
    let pedido = 0, antes = 0;

    const pintar = () => {
      cartoes.forEach((el, i) => {
        const a = aceso(p, i);
        el.style.setProperty("--entrada", a.entrada.toFixed(4));
        el.style.setProperty("--borda", a.borda.toFixed(4));
        el.toggleAttribute("data-aceso", a.borda > 0.5);
      });
      lista.toggleAttribute("data-completo", p >= tudo - 0.001);
    };
    const quadro = (t: number) => {
      pedido = 0;
      const alvo = alcance(caixas, window.innerHeight * 0.74 - lista.getBoundingClientRect().top);
      const dt = antes ? Math.min(0.05, (t - antes) / 1000) : 0;
      antes = t;
      if (alvo <= p) return void (antes = 0);
      p = Math.min(alvo, p + dt * RITMO);
      pintar();
      pedido = requestAnimationFrame(quadro);
    };
    const seguir = () => { if (!pedido && p < tudo) pedido = requestAnimationFrame(quadro); };
    const medir = () => {
      caixas = cartoes.map((el) => ({ x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight }));
      fioDoCaminho(caixas).forEach((t, i) => {
        for (const nome of ["entrada", "borda"] as const) cartoes[i]!.querySelectorAll(`g[data-trecho=${nome}] path, path[data-trecho=${nome}]`).forEach((e) => e.setAttribute("d", t[nome]));
      });
      pintar();
      seguir();
    };
    const o = new ResizeObserver(medir);
    cartoes.forEach((c) => o.observe(c));
    window.addEventListener("scroll", seguir, { passive: true });
    return () => {
      o.disconnect();
      window.removeEventListener("scroll", seguir);
      cancelAnimationFrame(pedido);
    };
  }, []);
  return null;
}
