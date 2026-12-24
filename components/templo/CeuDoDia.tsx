"use client";

import { useCirculo } from "@/lib/circulo";
import { useEffect, useRef } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { GLIFO_SIGNO, NOME_SIGNO } from "@/lib/astro/nomes";
import { SIGNOS } from "@/lib/astro/tipos";
import type { Alinhamento } from "@/lib/templo/alinhamento";
import type { Planeta } from "@/lib/templo/dia";

const COR: Record<Planeta, string> = { lua: "226 232 255", mercurio: "150 232 214", venus: "255 176 214", sol: "255 206 104", marte: "255 116 84", jupiter: "186 150 255", saturno: "214 190 140" };
/** Segundos até os astros chegarem ao lugar em que estão hoje. */
const CHEGADA = 3.4;
const TAU = Math.PI * 2;
const limitar = (v: number) => Math.max(0, Math.min(1, v));
const chega = (v: number) => 1 - (1 - limitar(v)) ** 4;
/** Número estável para cada índice: o mesmo céu de estrelas em toda visita. */
const sorte = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const ESTRELAS = Array.from({ length: 130 }, (_, i) => ({ a: sorte(i) * TAU, r: Math.sqrt(sorte(i + 500)) * 0.98, raio: 0.4 + sorte(i + 900) ** 3 * 1.3, fase: sorte(i + 1300) * TAU }));

/** O céu de hoje num medalhão: os sete céus em volta de quem olha, cada astro no grau em que está, e as linhas dos encontros. */
export function CeuDoDia({ astros, encontros, regente, titulo }: Pick<Alinhamento, "astros" | "encontros" | "titulo"> & { regente: Planeta }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const calmo = useMenosMovimento();
  useCirculo(tela);

  useEffect(() => {
    const canvas = tela.current;
    const c = canvas?.getContext("2d");
    if (!canvas || !c || typeof IntersectionObserver === "undefined" || typeof ResizeObserver === "undefined") return;
    let [lado, pedido, vivido, antes] = [0, 0, 0, 0];
    let visivel = true;
    let fundo: HTMLCanvasElement | null = null;
    const letra = getComputedStyle(canvas).fontFamily;

    /** A névoa e o anel dos signos não mudam: pintados uma vez só. */
    const pintarFundo = (d: number) => {
      fundo = document.createElement("canvas");
      fundo.width = fundo.height = lado * d;
      const f = fundo.getContext("2d")!;
      f.scale(d, d);
      f.translate(lado / 2, lado / 2);
      const R = lado / 2;
      f.beginPath();
      f.arc(0, 0, R - 1, 0, TAU);
      f.clip();
      f.fillStyle = "#070312";
      f.fillRect(-R, -R, lado, lado);
      for (const [x, y, r, cor] of [[-0.35, -0.3, 0.95, "92 40 170 / .62"], [0.45, 0.35, 0.85, "28 70 160 / .5"], [0.15, -0.55, 0.6, "190 70 130 / .3"], [0, 0, 0.55, "255 190 90 / .2"]] as const) {
        const g = f.createRadialGradient(x * R, y * R, 0, x * R, y * R, r * R);
        g.addColorStop(0, `rgb(${cor})`);
        g.addColorStop(1, "rgb(0 0 0 / 0)");
        f.fillStyle = g;
        f.fillRect(-R, -R, lado, lado);
      }
    };

    const ponto = (lon: number, r: number): [number, number] => {
      const t = Math.PI + (lon * Math.PI) / 180;
      return [Math.cos(t) * r, -Math.sin(t) * r];
    };

    const desenhar = (t: number) => {
      if (!lado || !fundo) return;
      const R = lado / 2;
      const p = chega(t / CHEGADA);
      const ceu = (i: number) => R * (0.2 + i * 0.085);
      const lugar = new Map(astros.map((a, i) => [a.corpo, ponto(a.lon - (1 - p) * (260 - i * 28), ceu(i))]));
      c.clearRect(0, 0, lado, lado);
      c.drawImage(fundo, 0, 0, lado, lado);
      c.save();
      c.translate(R, R);

      c.fillStyle = "#fff";
      for (const e of ESTRELAS) {
        const giro = e.a + t * 0.006;
        c.globalAlpha = (0.35 + 0.35 * Math.sin(t * 1.3 + e.fase)) * limitar(t / 0.8);
        c.beginPath();
        c.arc(Math.cos(giro) * e.r * R, Math.sin(giro) * e.r * R, e.raio, 0, TAU);
        c.fill();
      }

      // O anel dos doze signos se traça e para no grau certo.
      const anel = chega(t / 2.2);
      c.strokeStyle = c.fillStyle = "rgb(240 206 132)";
      c.lineWidth = 1;
      for (const [r, brilho] of [[0.985, 0.9], [0.83, 0.55]] as const) {
        c.globalAlpha = brilho;
        c.beginPath();
        c.arc(0, 0, R * r, -Math.PI / 2, -Math.PI / 2 + TAU * anel);
        c.stroke();
      }
      c.textAlign = "center";
      c.textBaseline = "middle";
      SIGNOS.forEach((s, i) => {
        const acende = limitar(t * 1.6 - i * 0.14);
        const giro = (1 - anel) * 40;
        c.globalAlpha = 0.5 * acende;
        c.beginPath();
        c.moveTo(...ponto(i * 30 + giro, R * 0.83));
        c.lineTo(...ponto(i * 30 + giro, R * 0.985));
        c.stroke();
        const habitado = astros.some((a) => a.signo === s);
        c.globalAlpha = (habitado ? 1 : 0.5) * acende;
        c.font = `${R * 0.095}px ${letra}`;
        c.fillText(GLIFO_SIGNO[s], ...ponto(i * 30 + 15 + giro, R * 0.907));
      });

      // Os sete céus.
      c.lineWidth = 0.7;
      astros.forEach((a, i) => {
        c.globalAlpha = 0.2 * limitar(t * 1.4 - i * 0.12);
        c.beginPath();
        c.arc(0, 0, ceu(i), 0, TAU);
        c.stroke();
      });

      // Os encontros: o mais exato é um rio de luz; os outros, fios.
      const liga = limitar((t - CHEGADA * 0.72) / 1.1);
      if (liga > 0) encontros.forEach((e, i) => {
        const [de, ate] = [lugar.get(e.a)!, lugar.get(e.b)!];
        const no = (k: number): [number, number] => [de[0] + (ate[0] - de[0]) * k, de[1] + (ate[1] - de[1]) * k];
        c.beginPath();
        c.moveTo(...de);
        c.lineTo(...no(liga));
        if (i > 0) {
          c.globalAlpha = 0.2;
          c.lineWidth = 0.8;
          c.stroke();
          return;
        }
        for (const [largura, brilho] of [[7, 0.12], [3.4, 0.28], [1.3, 0.95]] as const) {
          c.globalAlpha = brilho * (0.82 + 0.18 * Math.sin(t * 2.1));
          c.lineWidth = largura;
          c.stroke();
        }
        if (liga < 1 || calmo) return;
        c.fillStyle = "#fff4d6";
        for (let k = 0; k < 4; k++) {
          const f = (t * 0.28 + k / 4) % 1;
          c.globalAlpha = Math.sin(Math.PI * f);
          c.beginPath();
          c.arc(...no(f), 1.7, 0, TAU);
          c.fill();
        }
      });

      // Quem olha está no centro.
      const pulso = 1 + 0.08 * Math.sin(t * 1.7);
      const luz = c.createRadialGradient(0, 0, 0, 0, 0, R * 0.13 * pulso);
      luz.addColorStop(0, "rgb(255 246 214)");
      luz.addColorStop(0.18, "rgb(255 214 128 / .85)");
      luz.addColorStop(1, "rgb(255 170 70 / 0)");
      c.globalAlpha = limitar(t);
      c.fillStyle = luz;
      c.beginPath();
      c.arc(0, 0, R * 0.13 * pulso, 0, TAU);
      c.fill();

      astros.forEach((a, i) => {
        const [x, y] = lugar.get(a.corpo)!;
        const rege = a.corpo === regente;
        const r = R * (rege ? 0.062 : 0.05);
        c.globalAlpha = limitar(t * 1.4 - i * 0.12);
        // O rastro da chegada.
        if (p < 0.995) {
          c.strokeStyle = `rgb(${COR[a.corpo]})`;
          c.lineWidth = 2;
          c.beginPath();
          for (let k = 0; k <= 12; k++) c.lineTo(...ponto(a.lon - (1 - p) * (260 - i * 28) - (1 - p) * k * 5, ceu(i)));
          c.stroke();
        }
        const aura = r * (rege ? 3.1 + 0.5 * Math.sin(t * 2) : 2.2);
        const g = c.createRadialGradient(x, y, r * 0.5, x, y, aura);
        g.addColorStop(0, `rgb(${COR[a.corpo]} / ${rege ? 0.75 : 0.5})`);
        g.addColorStop(1, `rgb(${COR[a.corpo]} / 0)`);
        c.fillStyle = g;
        c.beginPath();
        c.arc(x, y, aura, 0, TAU);
        c.fill();
        c.fillStyle = "#0b0618";
        c.strokeStyle = `rgb(${COR[a.corpo]})`;
        c.lineWidth = 1.2;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.fill();
        c.stroke();
        c.fillStyle = `rgb(${COR[a.corpo]})`;
        c.font = `${r * 1.45}px ${letra}`;
        c.fillText(a.glifo, x, y + r * 0.08);
      });
      c.restore();
    };

    const quadro = (ms: number) => {
      pedido = 0;
      if (!visivel || document.hidden) return void (antes = 0);
      vivido += antes ? Math.min(0.05, (ms - antes) / 1000) : 0;
      antes = ms;
      desenhar(vivido);
      pedido = requestAnimationFrame(quadro);
    };
    const seguir = () => {
      if (calmo) desenhar(CHEGADA * 3);
      else if (!pedido) pedido = requestAnimationFrame(quadro);
    };
    const medida = new ResizeObserver(() => {
      if (canvas.clientWidth === lado) return;
      const d = Math.min(2, window.devicePixelRatio || 1);
      lado = canvas.clientWidth;
      canvas.width = canvas.height = lado * d;
      c.setTransform(d, 0, 0, d, 0, 0);
      if (lado) pintarFundo(d);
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
    };
  }, [astros, encontros, regente, calmo]);

  return (
    <div className="ceu-medalhao" role="img" aria-label={`O céu de hoje. ${titulo}. ${astros.map((a) => `${a.nome} em ${NOME_SIGNO[a.signo]}`).join(", ")}.`}>
      <canvas ref={tela} aria-hidden className="absolute inset-0 h-full w-full rounded-full" />
    </div>
  );
}
