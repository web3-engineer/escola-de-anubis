"use client";

import { useEffect, useRef } from "react";
import { proximaParada } from "@/lib/landing/navegacao";

/** Avança por quadros e respeita conteúdo alto, rolagens internas e movimento reduzido. */
export function NavegarSecoes() {
  const matriz = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const landing = document.querySelector<HTMLElement>(".landing:not(.aberta)");
    if (!landing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let ultimo = -Infinity, acumulado = 0, acumEm = 0;
    let toque: { x: number; y: number; vertical: boolean; alvo: EventTarget | null } | null = null;
    let primeira = true;

    const efeito = () => {
      const el = matriz.current;
      if (!el) return;
      el.classList.remove("ativa");
      void el.offsetWidth;
      el.classList.add("ativa");
    };
    const observer = new IntersectionObserver((entradas) => {
      if (!entradas.some((e) => e.isIntersecting)) return;
      if (primeira) { primeira = false; return; }
      efeito();
    }, { rootMargin: "-43% 0px -48% 0px" });
    landing.querySelectorAll("main > section").forEach((secao) => observer.observe(secao));

    const pontos = () => [...landing.querySelectorAll<HTMLElement>("main > section, footer, [data-parada-mobile]")]
      .filter((el) => !el.hasAttribute("data-parada-mobile") || window.innerWidth < 768)
      .map((el) => el.getBoundingClientRect().top + window.scrollY - (el.dataset.paradaMobile === "arte" ? 170 : 88));
    const mover = (sentido: 1 | -1) => {
      const agora = performance.now();
      if (agora - ultimo < 700) return;
      const destino = proximaParada(window.scrollY, window.innerHeight, document.documentElement.scrollHeight - window.innerHeight, pontos(), sentido);
      if (destino === null) return;
      ultimo = agora;
      window.scrollTo({ top: destino, behavior: "smooth" });
    };
    const rolavel = (alvo: EventTarget | null) => {
      let el = alvo instanceof Element ? alvo : null;
      if (el?.closest("input, textarea, select, [contenteditable=true], iframe, video, dialog")) return true;
      while (el && el !== landing) {
        const estilo = getComputedStyle(el);
        if (/(auto|scroll)/.test(estilo.overflowY) && el.scrollHeight > el.clientHeight + 1) return true;
        el = el.parentElement;
      }
      return false;
    };
    const roda = (e: WheelEvent) => {
      if (!(e.target instanceof Node) || !landing.contains(e.target)) return;
      if (e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || rolavel(e.target)) return;
      if (!e.deltaY) return;
      e.preventDefault();
      const agora = performance.now();
      if (agora - ultimo < 700) return;
      if (agora - acumEm > 180 || Math.sign(acumulado) !== Math.sign(e.deltaY)) acumulado = 0;
      acumEm = agora;
      acumulado += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1);
      if (Math.abs(acumulado) >= 8) { mover(acumulado > 0 ? 1 : -1); acumulado = 0; }
    };
    const iniciar = (e: TouchEvent) => {
      if (!(e.target instanceof Node) || !landing.contains(e.target) || e.touches.length !== 1 || rolavel(e.target)) { toque = null; return; }
      toque = { x: e.touches[0]!.clientX, y: e.touches[0]!.clientY, vertical: false, alvo: e.target };
    };
    const arrastar = (e: TouchEvent) => {
      if (!toque || e.touches.length !== 1 || rolavel(toque.alvo)) return;
      const dx = e.touches[0]!.clientX - toque.x, dy = e.touches[0]!.clientY - toque.y;
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.2) toque.vertical = true;
      if (toque.vertical && e.cancelable) e.preventDefault();
    };
    const soltar = (e: TouchEvent) => {
      if (!toque || !e.changedTouches.length) return;
      const dy = e.changedTouches[0]!.clientY - toque.y;
      if (toque.vertical && Math.abs(dy) > 32) mover(dy < 0 ? 1 : -1);
      toque = null;
    };
    window.addEventListener("wheel", roda, { passive: false });
    window.addEventListener("touchstart", iniciar, { passive: true });
    window.addEventListener("touchmove", arrastar, { passive: false });
    window.addEventListener("touchend", soltar, { passive: true });
    const cancelar = () => { toque = null; };
    window.addEventListener("touchcancel", cancelar, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("wheel", roda);
      window.removeEventListener("touchstart", iniciar);
      window.removeEventListener("touchmove", arrastar);
      window.removeEventListener("touchend", soltar);
      window.removeEventListener("touchcancel", cancelar);
    };
  }, []);
  return <div ref={matriz} aria-hidden className="landing-matriz"><i /><i /><i /></div>;
}
