"use client";

import { useEffect, useRef } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";

const FIOS = [
  { onda: 0.052, passo: 1.5, fase: 0, alto: 6.5, brilho: 0.85, traco: 1.3 },
  { onda: 0.037, passo: -1.1, fase: 2.1, alto: 8.5, brilho: 0.5, traco: 0.9 },
  { onda: 0.081, passo: 2.3, fase: 4.2, alto: 4, brilho: 0.4, traco: 0.7 },
];
const FAISCAS = Array.from({ length: 9 }, (_, i) => ({ ritmo: 0.13 + (i % 4) * 0.035, inicio: i / 9, fio: i % 3, raio: 0.9 + (i % 3) * 0.45 }));

/** O fio de energia atrás dos passos: corre da esquerda até o passo que a pessoa abriu, ou até o próximo do dia. */
export function FluxoDosPassos({ alvo, passos }: { alvo: number; passos: number }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const destino = useRef(alvo);
  const redesenhar = useRef<() => void>(() => {});
  const calmo = useMenosMovimento();

  useEffect(() => {
    destino.current = alvo;
    redesenhar.current();
  }, [alvo]);

  useEffect(() => {
    const canvas = tela.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    let [largura, altura, pedido, ponta, antes, quadros] = [0, 0, 0, -1, 0, 0];
    let cor = "";
    let visivel = true;

    const desenhar = (t: number, dt: number) => {
      if (!largura) return;
      // Fora da página (saindo dela), o canvas já não tem cor: não há o que desenhar.
      if (quadros++ % 30 === 0 || !cor) cor = getComputedStyle(canvas).color;
      if (!cor) return;
      const meio = altura / 2;
      const no = (i: number) => (largura * (i + 0.5)) / passos;
      // Com o dia completo, a energia atravessa os três e segue.
      const chegada = destino.current >= passos ? largura : no(destino.current);
      ponta = ponta < 0 || calmo ? chegada : ponta + (chegada - ponta) * Math.min(1, dt * 2.6);
      const y = (f: (typeof FIOS)[number], x: number) => {
        // Os fios se juntam em cada losango e se abrem entre eles.
        const aberto = Math.abs(Math.sin((Math.PI * (x - no(0))) / (largura / passos)));
        return meio + f.alto * aberto * Math.sin(x * f.onda + t * f.passo + f.fase);
      };
      c.clearRect(0, 0, largura, altura);
      c.strokeStyle = c.fillStyle = c.shadowColor = cor;
      c.globalAlpha = 0.22;
      c.lineWidth = 1;
      c.shadowBlur = 0;
      c.beginPath();
      c.moveTo(ponta, meio);
      c.lineTo(Math.max(ponta, no(passos - 1)), meio);
      c.stroke();
      const luz = c.createLinearGradient(0, 0, Math.max(ponta, 1), 0);
      luz.addColorStop(0, "transparent");
      luz.addColorStop(Math.min(0.3, 30 / Math.max(ponta, 100)), cor);
      luz.addColorStop(1, cor);
      c.strokeStyle = luz;
      c.shadowBlur = 7;
      for (const f of FIOS) {
        c.globalAlpha = f.brilho;
        c.lineWidth = f.traco;
        c.beginPath();
        for (let x = 0; x <= ponta; x += 3) c.lineTo(x, y(f, x));
        c.lineTo(ponta, y(f, ponta));
        c.stroke();
      }
      if (calmo) return;
      c.shadowBlur = 10;
      for (const s of FAISCAS) {
        const p = (s.inicio + t * s.ritmo) % 1;
        const x = p * ponta;
        c.globalAlpha = Math.sin(Math.PI * p);
        c.beginPath();
        c.arc(x, y(FIOS[s.fio]!, x), s.raio, 0, 7);
        c.fill();
      }
    };

    const quadro = (ms: number) => {
      pedido = 0;
      if (!visivel || document.hidden) return;
      desenhar((ms / 1000) % 3600, Math.min(0.05, (ms - antes) / 1000));
      antes = ms;
      pedido = requestAnimationFrame(quadro);
    };
    const seguir = () => {
      if (calmo) desenhar(1.4, 1);
      else if (!pedido) pedido = requestAnimationFrame(quadro);
    };
    redesenhar.current = () => {
      if (calmo) seguir();
    };
    const medida = new ResizeObserver(() => {
      const d = Math.min(2, window.devicePixelRatio || 1);
      [largura, altura] = [canvas.clientWidth, canvas.clientHeight];
      [canvas.width, canvas.height] = [largura * d, altura * d];
      c.setTransform(d, 0, 0, d, 0, 0);
      ponta = -1;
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
      redesenhar.current = () => {};
    };
  }, [calmo, passos]);

  return <canvas ref={tela} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 h-14 w-full text-ouro" />;
}
