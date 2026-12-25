"use client";

import { useEffect, useRef, useState } from "react";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { acender, type Face } from "@/lib/templo/luzDaLua";
import { LuaPequena } from "./LuaPequena";

const volta = (v: number) => ((v % 360) + 360) % 360;

/** A face da Lua, lida uma vez em cada tamanho. */
function lerFace(img: HTMLImageElement, lado: number): Face {
  const c = document.createElement("canvas");
  c.width = lado * 3;
  c.height = lado;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  g.drawImage(img, 0, 0, lado * 3, lado);
  const d = g.getImageData(0, 0, lado * 3, lado).data;
  return { brilho: d, tomX: d, tomY: d, passo: 4, inicio: [0, lado * 4, lado * 8], linha: lado * 3 };
}

/** A Lua grande, acesa pelo Sol da fase. Quando o ângulo muda, a sombra anda até o lugar novo. */
export function LuaViva({ angulo, className = "" }: { angulo: number; className?: string }) {
  const tela = useRef<HTMLCanvasElement>(null);
  const calmo = useMenosMovimento();
  const faces = useRef<{ pequena: Face; grande: Face; lado: number } | null>(null);
  const agora = useRef(angulo);
  const [pronta, setPronta] = useState(false);

  useEffect(() => {
    const img = new window.Image();
    let vivo = true;
    img.onload = () => {
      const c = tela.current;
      if (!vivo || !c) return;
      const lado = Math.min(640, Math.max(256, Math.round(c.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
      faces.current = { lado, grande: lerFace(img, lado), pequena: lerFace(img, 200) };
      setPronta(true);
    };
    img.src = "/arte/lua/face.webp";
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    const c = tela.current, f = faces.current;
    if (!pronta || !c || !f) return;
    const g = c.getContext("2d")!;
    const pintar = (a: number, nitida: boolean) => {
      const lado = nitida ? f.lado : 200;
      if (c.width !== lado) c.width = c.height = lado;
      const quadro = g.createImageData(lado, lado);
      acender(quadro.data, lado, nitida ? f.grande : f.pequena, a);
      g.putImageData(quadro, 0, 0);
    };
    // Pelo caminho mais curto: do fim do ciclo para o começo a sombra não volta tudo.
    const de = agora.current, passo = ((angulo - de + 540) % 360) - 180;
    if (calmo || Math.abs(passo) < 0.5) { agora.current = volta(angulo); return pintar(angulo, true); }
    let pedido = 0, inicio = 0;
    const dura = 260 + Math.min(900, Math.abs(passo) * 7);
    const andar = (t: number) => {
      inicio ||= t;
      const k = Math.min(1, (t - inicio) / dura), s = 1 - (1 - k) ** 3;
      agora.current = volta(de + passo * s);
      pintar(agora.current, k === 1);
      if (k < 1) pedido = requestAnimationFrame(andar);
    };
    pedido = requestAnimationFrame(andar);
    return () => cancelAnimationFrame(pedido);
  }, [angulo, calmo, pronta]);

  return (
    <span aria-hidden className={`lua-viva ${className}`}>
      {!pronta && <LuaPequena angulo={angulo} className="absolute inset-0 blur-[1px]" />}
      <canvas ref={tela} width={256} height={256} className="absolute inset-0 h-full w-full" />
    </span>
  );
}
