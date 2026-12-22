"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { ajustar, brilhar, desenharRoda, GIRO_REPOUSO, lerCores, RAIO, repouso, roda } from "@/lib/rito/cena";
import { avancar, desenharMandala, preencher } from "@/lib/rito/mandala";

/** Onde a roda não aparece: quem já é da casa entra ou recupera o acesso (essas telas têm os seus próprios traços). */
const SEM_RODA = ["/rito/entrar", "/rito/recuperar"];
/** Depois da revelação tudo já foi respondido: a mandala está inteira, mesmo para quem recarregou a página. */
const INTEIRA = ["/rito/frase", "/rito/instalar"];

/**
 * A roda que acompanha o rito, atrás dos cartões: gira devagar, acende uma ponta por passo e brilha a cada letra.
 * Em volta dela a mandala se desenha conforme a pessoa preenche os campos (ver lib/rito/mandala.ts).
 * Na revelação ela se apaga: quem gira ali é o céu da própria pessoa.
 */
export function FundoRito() {
  const caminho = usePathname();
  const visivel = !SEM_RODA.includes(caminho);
  const apagada = caminho === "/rito/selo";
  const calmo = useMenosMovimento();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (INTEIRA.includes(caminho)) preencher();
  }, [caminho]);

  useEffect(() => {
    const canvas = ref.current;
    const c = canvas?.getContext("2d");
    if (!visivel || !canvas || !c) return;
    let cores = lerCores();
    let { w, h } = ajustar(canvas, c);
    const dimensionar = () => {
      ({ w, h } = ajustar(canvas, c)); // limpa o canvas
      desenhado = "";
    };
    const tema = new MutationObserver(() => {
      cores = lerCores();
    });
    tema.observe(document.documentElement, { attributes: true, attributeFilter: ["data-tema"] });
    window.addEventListener("resize", dimensionar);
    if (!calmo) document.addEventListener("input", brilhar);
    let anterior: number | undefined;
    let quadro = 0;
    let desenhado = "";
    const passo = (t: number) => {
      const dt = Math.min(0.05, (t - (anterior ?? t)) / 1000);
      anterior = t;
      if (!calmo) roda.giro += dt * (GIRO_REPOUSO + roda.brilho * 0.25);
      roda.brilho = Math.max(0, roda.brilho - dt * 0.9);
      // Parada (menos movimento), só redesenha quando algo muda: não gasta bateria à toa.
      const mexeu = avancar(dt, calmo);
      const cena = [roda.giro, roda.acesas, roda.brilho, w, h, cores.ouro].join();
      if (mexeu || cena !== desenhado) {
        const pose = repouso(w, h);
        desenharRoda(c, w, h, cores, { traco: 1, ...pose });
        desenharMandala(c, w / 2, h / 2, Math.min(w, h) * RAIO * pose.escala, roda.giro * 0.5, cores);
      }
      desenhado = cena;
      if (apagada && roda.brilho === 0) return;
      quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => {
      cancelAnimationFrame(quadro);
      tema.disconnect();
      window.removeEventListener("resize", dimensionar);
      document.removeEventListener("input", brilhar);
    };
  }, [visivel, calmo, apagada]);

  if (!visivel) return null;
  return <canvas ref={ref} aria-hidden className={`pointer-events-none fixed inset-0 z-0 h-full w-full transition-opacity duration-1000 ${apagada ? "opacity-0" : ""}`} />;
}
