"use client";

import { useEffect, useRef, useState } from "react";
import { relogio, type MidiaPronta } from "@/lib/midia/regras";
import { IconePausa, IconeTocar } from "./Icones";
import { assumirSom, soltarSom } from "./tocando";

const RITMOS = [1, 1.5, 2];

/** Áudio de uma publicação: tocar, a onda para pular de um ponto a outro, o tempo e a velocidade. */
export function Som({ audio, autor }: { audio: Pick<MidiaPronta, "url" | "duracao" | "onda">; autor: string }) {
  const som = useRef<HTMLAudioElement>(null);
  const [tocando, setTocando] = useState(false);
  const [em, setEm] = useState(0);
  const [ritmo, setRitmo] = useState(1);
  const [falhou, setFalhou] = useState(false);
  useEffect(() => { const e = som.current; return () => { if (e) { e.pause(); soltarSom(e); } }; }, []);
  const total = audio.duracao || 1;
  const parte = Math.min(1, em / total);
  return (
    <div className="som">
      <audio
        ref={som}
        src={audio.url}
        preload="none"
        onPlay={(e) => { assumirSom(e.currentTarget); setTocando(true); setFalhou(false); }}
        onPause={() => setTocando(false)}
        onEnded={() => setEm(0)}
        onTimeUpdate={(e) => setEm(e.currentTarget.currentTime)}
        onError={() => { setTocando(false); setFalhou(true); }}
      />
      <button
        type="button"
        aria-label={tocando ? "Pausar o áudio" : `Ouvir o áudio de ${autor}`}
        onClick={() => {
          const e = som.current!;
          if (!e.paused) return e.pause();
          if (e.error) e.load();
          e.playbackRate = ritmo;
          void e.play().catch(() => {});
        }}
        className="som-tocar"
      >
        {tocando ? <IconePausa /> : <IconeTocar />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="som-onda">
          {audio.onda.map((h, i) => <span key={i} aria-hidden style={{ height: `${h}%` }} data-passou={i / audio.onda.length < parte} />)}
          <input
            type="range"
            min={0}
            max={total}
            step={0.1}
            value={Math.min(em, total)}
            aria-label="Ponto do áudio"
            aria-valuetext={`${relogio(em)} de ${relogio(total)}`}
            onChange={(e) => { const t = Number(e.target.value); setEm(t); if (som.current) som.current.currentTime = t; }}
          />
        </div>
        <p className="mt-1 flex justify-between text-xs text-cinza">
          <span>{falhou ? "O áudio não carregou. Toque para tentar de novo." : relogio(em > 0 ? em : total)}</span>
          {!falhou && em > 0 && <span>{relogio(total)}</span>}
        </p>
      </div>
      <button
        type="button"
        aria-label={`Velocidade ${String(ritmo).replace(".", ",")} vezes. Mudar`}
        onClick={() => { const r = RITMOS[(RITMOS.indexOf(ritmo) + 1) % RITMOS.length]!; setRitmo(r); if (som.current) som.current.playbackRate = r; }}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm text-cinza hover:text-pergaminho"
      >
        {String(ritmo).replace(".", ",")}×
      </button>
    </div>
  );
}
