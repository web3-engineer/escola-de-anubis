"use client";

import { useEffect, useRef } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { useCirculo } from "@/lib/circulo";
import { criarBuraco } from "@/lib/oraculo/buraco";
import { Rosto } from "./Rosto";
import { usePresenca } from "./usePresenca";

const CHEGADA = 2.4;
/** Quanto o portal já viveu nesta visita: ao mudar de tamanho ou de lugar na página, ele continua de onde estava. */
const vida = { gas: 0, fundo: 0, pensa: 0, chega: 0, visto: 0 };

/**
 * O Oráculo é um portal: o mesmo círculo do céu do Templo, e de vez em quando o rosto de Anúbis surge lá dentro. Pensando, o disco
 * acelera, a janela se abre mais e ele se aproxima. Quem pede menos movimento vê um quadro só.
 */
export function Portal({ pensando = false, className = "" }: { pensando?: boolean; className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const calmo = useMenosMovimento();
  const pensa = useRef(pensando);
  const visivel = usePresenca(pensando, calmo);
  useCirculo(tela);
  useEffect(() => {
    pensa.current = pensando;
  }, [pensando]);

  useEffect(() => {
    const canvas = tela.current;
    if (!canvas || typeof ResizeObserver === "undefined" || typeof IntersectionObserver === "undefined") return;
    const cena = criarBuraco(canvas);
    if (!cena) return;
    canvas.dataset.vivo = "";
    // Depois de um tempo fora do Oráculo, o portal se abre de novo; mudando de lugar, não.
    if (performance.now() - vida.visto > 3000) vida.chega = 0;
    let [pedido, antes, visivel, pular] = [0, 0, true, false];
    const pintar = () => canvas.width > 0 && cena.desenhar(vida);
    const quadro = (ms: number) => {
      pedido = 0;
      if (!visivel || document.hidden) return void (antes = 0);
      const dt = antes ? Math.min(0.05, (ms - antes) / 1000) : 0;
      antes = ms;
      vida.visto = ms;
      vida.pensa += ((pensa.current ? 1 : 0) - vida.pensa) * Math.min(1, dt * 1.8);
      vida.gas += dt * (0.22 + 1.5 * vida.pensa);
      vida.fundo += dt * (0.5 + 2.4 * vida.pensa);
      vida.chega = Math.min(1, vida.chega + dt / CHEGADA);
      // Em repouso o movimento é lento: metade dos quadros basta e poupa bateria.
      pular = !pular && vida.pensa < 0.05 && vida.chega === 1;
      if (!pular) pintar();
      pedido = requestAnimationFrame(quadro);
    };
    const seguir = () => {
      if (!calmo) return void (pedido ||= requestAnimationFrame(quadro));
      vida.chega = 1;
      pintar();
    };
    const medida = new ResizeObserver(() => {
      const lado = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (lado && lado !== canvas.width) {
        canvas.width = canvas.height = lado;
        pintar();
      }
      seguir();
    });
    medida.observe(canvas);
    const vista = new IntersectionObserver(([e]) => {
      visivel = e?.isIntersecting ?? true;
      if (visivel) seguir();
    });
    vista.observe(canvas);
    document.addEventListener("visibilitychange", seguir);
    return () => {
      cancelAnimationFrame(pedido);
      medida.disconnect();
      vista.disconnect();
      document.removeEventListener("visibilitychange", seguir);
      // Só quando o portal sai mesmo da página: o mesmo canvas pode voltar a ser usado em seguida.
      setTimeout(() => !canvas.isConnected && cena.soltar());
    };
  }, [calmo]);

  return (
    <div className={`ceu-medalhao oraculo-portal ${className}`} data-pensando={pensando} aria-hidden="true">
      <canvas ref={tela} className="absolute inset-0 h-full w-full rounded-full" />
      <Rosto visivel={visivel} urgente />
    </div>
  );
}
