"use client";

import { useEffect, useRef, useState } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { acender, FOLGA, type Fogo } from "@/lib/templo/fogo";

/** O nome do arcanjo do dia, ardendo devagar. O texto continua no HTML: sem WebGL ou com "menos movimento", fica dourado e parado. */
export function NomeEmFogo({ nome }: { nome: string }) {
  const letra = useRef<HTMLSpanElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [aceso, setAceso] = useState(false);
  const calmo = useMenosMovimento();

  useEffect(() => {
    const [alvo, canvas] = [letra.current, tela.current];
    if (calmo || !alvo || !canvas || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    let fogo: Fogo | null = null;
    let pedido = 0;
    let visivel = true;
    let vivo = true;
    let largura = 0;
    const passo = (ms: number) => {
      pedido = 0;
      if (!fogo || !visivel || document.hidden) return;
      fogo.quadro(ms / 1000 % 3600, document.documentElement.dataset.tema === "claro");
      pedido = requestAnimationFrame(passo);
    };
    const seguir = () => {
      if (!pedido && vivo) pedido = requestAnimationFrame(passo);
    };
    const preparar = () => {
      if (!vivo || alvo.offsetWidth === largura) return;
      largura = alvo.offsetWidth;
      fogo?.fim();
      fogo = acender(canvas, alvo);
      setAceso(fogo !== null);
      seguir();
    };
    const vista = new IntersectionObserver(([e]) => {
      visivel = e?.isIntersecting ?? true;
      if (visivel) seguir();
    });
    vista.observe(alvo);
    const medida = new ResizeObserver(preparar);
    // A máscara é desenhada com a fonte da Escola: só depois de ela chegar.
    void document.fonts.ready.then(() => vivo && medida.observe(alvo));
    document.addEventListener("visibilitychange", seguir);
    const apagou = (e: Event) => {
      e.preventDefault();
      fogo = null;
      setAceso(false);
    };
    canvas.addEventListener("webglcontextlost", apagou);
    return () => {
      vivo = false;
      cancelAnimationFrame(pedido);
      vista.disconnect();
      medida.disconnect();
      document.removeEventListener("visibilitychange", seguir);
      canvas.removeEventListener("webglcontextlost", apagou);
      fogo?.fim();
    };
  }, [calmo, nome]);

  return (
    <span className="nome-fogo" data-aceso={aceso && !calmo}>
      <span ref={letra} className="nome-fogo-letra">{nome}</span>
      <canvas ref={tela} aria-hidden style={{ inset: `${-FOLGA.cima}em ${-FOLGA.lado}em ${-FOLGA.baixo}em`, width: `calc(100% + ${2 * FOLGA.lado}em)`, height: `calc(100% + ${FOLGA.cima + FOLGA.baixo}em)` }} />
    </span>
  );
}
