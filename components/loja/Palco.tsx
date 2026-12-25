"use client";

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent as Toque } from "react";
import { criarPeca, type Lugar, type Pose } from "@/lib/loja/peca";

const FRENTE = -0.3;
const MAX_GIRO = 0.68;
const MAX_ZOOM = 4;
const prender = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** O altar de um produto recortado: ele chega girando, a pessoa gira com o dedo e chega perto para ver os detalhes. */
export function Palco({ src, nome, className = "" }: { src: string; nome: string; className?: string }) {
  const caixa = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const [estado, setEstado] = useState<"abrindo" | "peca" | "foto">("abrindo");
  const [perto, setPerto] = useState(false);
  const [mexeu, setMexeu] = useState(false);
  /** Para onde a peça vai; o desenho corre atrás. */
  const alvo = useRef<Pose>({ giro: FRENTE, tombo: 0.03, zoom: 1, x: 0, y: 0 });
  const mao = useRef({ dedos: new Map<number, { x: number; y: number }>(), pegou: false, andou: 0, ultimo: 0, acordar: () => {}, lugar: null as Lugar | null });

  // Pinça no trackpad. A roda comum continua rolando a página.
  const roda = useEffectEvent((e: WheelEvent) => {
    if (!e.ctrlKey) return;
    e.preventDefault();
    aproximar(alvo.current.zoom * Math.exp(-e.deltaY * 0.012), e.clientX, e.clientY);
  });

  useEffect(() => {
    const [c, m, fora] = [tela.current!, mao.current, caixa.current!];
    const calmo = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let [quadro, antes, vivo, visivel, nascido] = [0, 0, true, true, 0];
    let peca: ReturnType<typeof criarPeca> = null;
    const pose: Pose = { ...alvo.current, giro: calmo ? FRENTE : FRENTE - 1 };

    const pintar = (agora: number) => {
      quadro = 0;
      if (!peca || !vivo || !visivel) return;
      const dt = Math.min(0.05, (agora - antes) / 1000 || 0.016);
      antes = agora;
      nascido ||= agora;
      const a = alvo.current;
      // Até alguém pegar nela, balança devagar, para a luz correr e o corpo aparecer.
      if (!m.pegou && !calmo) a.giro = FRENTE * Math.cos((agora - nascido) / 2600);
      const corre = 1 - Math.exp(-dt * (m.pegou ? 11 : 3.2));
      let falta = 0;
      for (const e of ["giro", "tombo", "zoom", "x", "y"] as const) {
        const d = a[e] - pose[e];
        falta = Math.max(falta, Math.abs(d));
        pose[e] = calmo ? a[e] : pose[e] + d * corre;
      }
      peca.desenhar(pose);
      const l = m.lugar!;
      // O chão acompanha quando a pessoa chega perto.
      fora.style.setProperty("--chao", `${l.chao + pose.y + (pose.zoom - 1) * (l.altura / 2)}px`);
      fora.style.setProperty("--pe", `${l.meio + pose.x + ((l.pe[0] + l.pe[1]) / 2 - l.meio) * pose.zoom}px`);
      fora.style.setProperty("--sola", `${(l.pe[1] - l.pe[0]) * pose.zoom}px`);
      if ((!calmo && !m.pegou) || falta > 0.0005) m.acordar();
    };
    m.acordar = () => { if (!quadro && vivo && visivel) quadro = requestAnimationFrame(pintar); };

    const foto = new Image();
    foto.crossOrigin = "anonymous";
    foto.onload = () => {
      if (!vivo) return;
      try {
        peca = criarPeca(c, foto);
      } catch {
        peca = null; // imagem que o navegador não deixa ler
      }
      if (!peca) return setEstado("foto");
      m.lugar = peca.medir();
      setEstado("peca");
      m.acordar();
    };
    foto.onerror = () => vivo && setEstado("foto");
    foto.src = src;
    const tamanho = new ResizeObserver(() => { if (peca) { m.lugar = peca.medir(); m.acordar(); } });
    tamanho.observe(c);
    const olho = new IntersectionObserver(([e]) => { visivel = e!.isIntersecting; m.acordar(); });
    olho.observe(c);
    const caiu = (e: Event) => { e.preventDefault(); if (vivo) setEstado("foto"); };
    c.addEventListener("webglcontextlost", caiu);
    const rodar = (e: WheelEvent) => roda(e);
    fora.addEventListener("wheel", rodar, { passive: false });
    return () => {
      vivo = false;
      cancelAnimationFrame(quadro);
      tamanho.disconnect();
      olho.disconnect();
      c.removeEventListener("webglcontextlost", caiu);
      fora.removeEventListener("wheel", rodar);
      peca?.soltar();
    };
  }, [src]);

  function pegar() {
    mao.current.pegou = true;
    setMexeu(true);
  }
  function limitar() {
    const [a, l] = [alvo.current, mao.current.lugar];
    if (!l) return;
    a.x = prender(a.x, ((a.zoom - 1) * l.largura) / 2);
    a.y = prender(a.y, ((a.zoom - 1) * l.altura) / 2);
  }
  /** Chega perto do ponto tocado, e não do meio. */
  function aproximar(zoom: number, clienteX?: number, clienteY?: number) {
    const [a, l, r] = [alvo.current, mao.current.lugar, caixa.current?.getBoundingClientRect()];
    if (!l || !r) return;
    pegar();
    const z = Math.max(1, Math.min(MAX_ZOOM, zoom));
    const [px, py] = clienteX === undefined ? [0, 0] : [clienteX - r.left - l.meio, clienteY! - r.top - (l.chao - l.altura / 2)];
    [a.x, a.y] = [px - ((px - a.x) * z) / a.zoom, py - ((py - a.y) * z) / a.zoom];
    a.zoom = z;
    limitar();
    setPerto(z > 1.05);
    mao.current.acordar();
  }
  const alternar = (x?: number, y?: number) => aproximar(alvo.current.zoom > 1.05 ? 1 : 2.4, x, y);

  function desce(e: Toque) {
    if ((e.target as Element).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    mao.current.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
    mao.current.andou = 0;
  }
  function anda(e: Toque) {
    const m = mao.current;
    const d = m.dedos.get(e.pointerId);
    if (!d || !m.lugar) return;
    const [dx, dy] = [e.clientX - d.x, e.clientY - d.y];
    m.andou += Math.hypot(dx, dy);
    const outro = [...m.dedos].find(([id]) => id !== e.pointerId)?.[1];
    if (outro) {
      const [era, e2] = [Math.hypot(d.x - outro.x, d.y - outro.y), Math.hypot(e.clientX - outro.x, e.clientY - outro.y)];
      if (era > 0) aproximar((alvo.current.zoom * e2) / era, (e.clientX + outro.x) / 2, (e.clientY + outro.y) / 2);
    } else if (m.andou > 4) {
      pegar();
      const a = alvo.current;
      if (a.zoom > 1.05) {
        a.x += dx;
        a.y += dy;
        limitar();
      } else {
        a.giro = prender(a.giro + (dx / e.currentTarget.clientWidth) * 2.6, MAX_GIRO);
        a.tombo = Math.max(-0.12, Math.min(0.34, a.tombo + (dy / e.currentTarget.clientHeight) * 1.4));
      }
      m.acordar();
    }
    m.dedos.set(e.pointerId, { x: e.clientX, y: e.clientY });
  }
  function sobe(e: Toque) {
    const m = mao.current;
    if (!m.dedos.delete(e.pointerId) || e.type === "pointercancel") return;
    // Dois toques no mesmo lugar: chega perto dali.
    if (m.andou < 8) {
      if (e.timeStamp - m.ultimo < 320) { alternar(e.clientX, e.clientY); m.ultimo = 0; } else m.ultimo = e.timeStamp;
    }
  }
  function tecla(e: React.KeyboardEvent) {
    const passo = { ArrowLeft: -0.16, ArrowRight: 0.16 }[e.key];
    if (!passo || e.target !== e.currentTarget) return;
    e.preventDefault();
    pegar();
    alvo.current.giro = prender(alvo.current.giro + passo, MAX_GIRO);
    mao.current.acordar();
  }

  return (
    <div ref={caixa} role="group" tabIndex={0} aria-label={`${nome}. Use as setas para girar.`} data-perto={perto || undefined} className={`palco ${className}`} onPointerDown={desce} onPointerMove={anda} onPointerUp={sobe} onPointerCancel={sobe} onKeyDown={tecla}>
      <span aria-hidden className="palco-fundo">
        <span className="palco-disco" />
        <span className="palco-chao" />
        <span className="palco-sola" />
      </span>
      <canvas ref={tela} aria-hidden className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${estado === "peca" ? "" : "opacity-0"}`} />
      {estado === "foto" && <FotoNoAltar src={src} nome={nome} />}
      {estado === "peca" && (
        <>
          <p aria-hidden className={`palco-dica ${mexeu ? "opacity-0" : ""}`}>Arraste para girar</p>
          <button type="button" onClick={() => alternar()} className="palco-lupa">{perto ? "Ver inteiro" : "Ver de perto"}</button>
        </>
      )}
    </div>
  );
}

/** O mesmo altar, parado: nos cartões da vitrine e onde o aparelho não faz a peça girar. */
function FotoNoAltar({ src, nome, aoFalhar }: { src: string; nome: string; aoFalhar?: () => void }) {
  return (
    <span className="palco-peca">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={nome} crossOrigin="anonymous" loading="lazy" draggable={false} onError={aoFalhar} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden crossOrigin="anonymous" loading="lazy" className="palco-sombra" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" aria-hidden crossOrigin="anonymous" loading="lazy" className="palco-reflexo" />
    </span>
  );
}

export function PalcoParado({ src, nome, aoFalhar }: { src: string; nome: string; aoFalhar?: () => void }) {
  return (
    <span
      className="palco palco-cartao block h-full w-full"
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--giro", `${((e.clientX - r.left) / r.width - 0.5) * 34}deg`);
        e.currentTarget.style.setProperty("--tombo", `${(0.5 - (e.clientY - r.top) / r.height) * 8}deg`);
      }}
      onPointerLeave={(e) => { for (const v of ["--giro", "--tombo"]) e.currentTarget.style.removeProperty(v); }}
    >
      <span aria-hidden className="palco-disco" />
      <span aria-hidden className="palco-chao" />
      <FotoNoAltar src={src} nome={nome} aoFalhar={aoFalhar} />
    </span>
  );
}
