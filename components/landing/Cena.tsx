"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Halo } from "@/components/landing/Halo";
import { Olhos } from "@/components/landing/Olhos";

/** O palco: os olhos acendem no escuro, a luz revela Anúbis, e as camadas se afastam com o ponteiro. */
export function Cena() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce), (hover: none)").matches) return;
    let quadro = 0;
    const alvo = { x: 0, y: 0 };
    const atual = { x: 0, y: 0 };
    const andar = () => {
      atual.x += (alvo.x - atual.x) * 0.07;
      atual.y += (alvo.y - atual.y) * 0.07;
      el.style.setProperty("--px", atual.x.toFixed(3));
      el.style.setProperty("--py", atual.y.toFixed(3));
      quadro = Math.abs(alvo.x - atual.x) + Math.abs(alvo.y - atual.y) > 0.004 ? requestAnimationFrame(andar) : 0;
    };
    const mover = (e: PointerEvent) => {
      alvo.x = (e.clientX / window.innerWidth) * 2 - 1;
      alvo.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!quadro && window.scrollY < window.innerHeight) quadro = requestAnimationFrame(andar);
    };
    window.addEventListener("pointermove", mover, { passive: true });
    return () => {
      window.removeEventListener("pointermove", mover);
      cancelAnimationFrame(quadro);
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observador = new IntersectionObserver(([entrada]) => {
      el.toggleAttribute("data-cena-fora", !entrada?.isIntersecting);
    });
    observador.observe(el);
    return () => observador.disconnect();
  }, []);

  return (
    <div ref={ref} className="cena pointer-events-none absolute inset-0">
      <div aria-hidden className="cena-raios" />
      <div aria-hidden className="cena-halo"><Halo className="size-full" /></div>
      <div className="cena-poeira" aria-hidden />
      <div className="cena-anubis">
        <Image src="/arte/anubis-guardiao.webp" alt="Anúbis de frente, com o cajado aceso na mão" width={1122} height={1402} preload sizes="(min-width: 768px) 46rem, 115vw" className="cena-figura h-full w-full" />
        <Olhos />
        <span aria-hidden className="cena-chama" />
      </div>
    </div>
  );
}
