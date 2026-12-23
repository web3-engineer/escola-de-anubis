"use client";

import { useEffect, useRef, useState } from "react";
import { relogio } from "@/lib/midia/regras";
import { IconeComSom, IconeSemSom, IconeTelaCheia, IconeTocar } from "./Icones";
import { assumirSom, lembrarSom, querSom, soltarSom } from "./tocando";

type Alvo = HTMLVideoElement & { webkitEnterFullscreen?: () => void };

/**
 * Vídeo de publicação. Começa sozinho (mudo) quando está à vista e para quando sai; um toque pausa e volta. Quem pediu
 * menos movimento ou economia de dados decide quando tocar.
 */
export function Video({ url, capa, duracao, autor, ativo = true }: { url: string; capa: string | null; duracao: number; autor: string; /** Numa galeria, só o que está na frente toca. */ ativo?: boolean }) {
  const alvo = useRef<Alvo>(null);
  const parou = useRef(false);
  const [tocando, setTocando] = useState(false);
  const [mudo, setMudo] = useState(true);
  const [em, setEm] = useState(0);
  const [falhou, setFalhou] = useState(false);

  const tocar = () => {
    const v = alvo.current;
    if (!v) return;
    if (v.error) v.load();
    v.muted = !querSom();
    // O navegador pode recusar som antes do primeiro toque na página: começa mudo.
    void v.play().catch(() => { v.muted = true; void v.play().catch(() => {}); });
  };

  useEffect(() => {
    const v = alvo.current;
    if (!v) return;
    const economia = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    const sozinho = !economia && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vista = false;
    const decidir = () => {
      if (vista && ativo && !document.hidden) { if (sozinho && !parou.current) tocar(); }
      else v.pause();
    };
    const olho = new IntersectionObserver(([x]) => { vista = x!.intersectionRatio >= 0.6; decidir(); }, { threshold: [0, 0.6] });
    olho.observe(v);
    document.addEventListener("visibilitychange", decidir);
    return () => { olho.disconnect(); document.removeEventListener("visibilitychange", decidir); v.pause(); soltarSom(v); };
  }, [ativo]);

  const alternar = () => {
    const v = alvo.current!;
    parou.current = !v.paused;
    if (v.paused) tocar();
    else v.pause();
  };
  return (
    <div className="video">
      <video
        ref={alvo}
        src={url}
        poster={capa ?? undefined}
        playsInline
        loop
        muted
        preload="none"
        aria-label={`Vídeo de ${autor}`}
        onClick={alternar}
        onPlay={(e) => { setTocando(true); setFalhou(false); if (!e.currentTarget.muted) assumirSom(e.currentTarget); }}
        onPause={() => setTocando(false)}
        onVolumeChange={(e) => { setMudo(e.currentTarget.muted); if (!e.currentTarget.muted && !e.currentTarget.paused) assumirSom(e.currentTarget); }}
        onTimeUpdate={(e) => setEm(e.currentTarget.currentTime)}
        onError={() => { setTocando(false); setFalhou(true); }}
      />
      {!tocando && (
        <button type="button" onClick={alternar} aria-label={`Tocar o vídeo de ${autor}`} className="video-tocar"><span><IconeTocar tamanho={30} /></span></button>
      )}
      {falhou && <p role="alert" className="video-recado">O vídeo não carregou. Toque para tentar de novo.</p>}
      <div className="video-barra">
        <input
          type="range"
          min={0}
          max={duracao || 1}
          step={0.1}
          value={Math.min(em, duracao || 1)}
          aria-label="Ponto do vídeo"
          aria-valuetext={`${relogio(em)} de ${relogio(duracao)}`}
          style={{ "--parte": `${(em / (duracao || 1)) * 100}%` } as React.CSSProperties}
          onChange={(e) => { const t = Number(e.target.value); setEm(t); if (alvo.current) alvo.current.currentTime = t; }}
        />
        <span className="shrink-0 text-xs tabular-nums">{relogio(duracao - em)}</span>
        <button type="button" onClick={() => { const v = alvo.current!; v.muted = !v.muted; lembrarSom(!v.muted); }} aria-label={mudo ? "Ligar o som" : "Desligar o som"}>{mudo ? <IconeSemSom tamanho={21} /> : <IconeComSom tamanho={21} />}</button>
        <button type="button" onClick={() => { const v = alvo.current!; if (v.requestFullscreen) void v.requestFullscreen().catch(() => {}); else v.webkitEnterFullscreen?.(); }} aria-label="Tela cheia"><IconeTelaCheia tamanho={20} /></button>
      </div>
    </div>
  );
}
