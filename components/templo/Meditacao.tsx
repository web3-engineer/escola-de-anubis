"use client";

import { useEffect, useRef, useState } from "react";

const TEMPOS = [3, 5, 10, 20];

/** Um sino feito na hora: três parciais que se apagam devagar. */
function tocarSino(som: AudioContext) {
  for (const [vezes, volume, dura] of [[1, 0.28, 6], [2.76, 0.11, 3.5], [5.4, 0.05, 1.8]] as const) {
    const [onda, ganho] = [som.createOscillator(), som.createGain()];
    onda.frequency.value = 216 * vezes;
    ganho.gain.setValueAtTime(0.0001, som.currentTime);
    ganho.gain.exponentialRampToValueAtTime(volume, som.currentTime + 0.015);
    ganho.gain.exponentialRampToValueAtTime(0.0001, som.currentTime + dura);
    onda.connect(ganho).connect(som.destination);
    onda.start();
    onda.stop(som.currentTime + dura);
  }
}

/** O relógio da meditação: conta pelo horário do fim, então continua certo mesmo se a tela apagar. */
export function Meditacao({ aoTerminar }: { aoTerminar: () => void }) {
  const [corrida, setCorrida] = useState<{ total: number } | null>(null);
  const [resta, setResta] = useState(0);
  const som = useRef<AudioContext | null>(null);
  const terminar = useRef(aoTerminar);
  useEffect(() => { terminar.current = aoTerminar; }, [aoTerminar]);
  useEffect(() => () => void som.current?.close().catch(() => {}), []);

  useEffect(() => {
    if (!corrida) return;
    let trava: WakeLockSentinel | null = null;
    let vivo = true;
    const fim = Date.now() + corrida.total;
    const acordar = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock?.request("screen").then((t) => (vivo ? (trava = t) : void t.release()), () => {});
    };
    acordar();
    const relogio = setInterval(() => {
      const falta = Math.max(0, fim - Date.now());
      setResta(falta);
      if (falta > 0) return;
      setCorrida(null);
      const s = som.current;
      if (s) void s.resume().then(() => tocarSino(s), () => {});
      navigator.vibrate?.([200, 120, 200]);
      terminar.current();
    }, 250);
    document.addEventListener("visibilitychange", acordar);
    return () => {
      vivo = false;
      clearInterval(relogio);
      document.removeEventListener("visibilitychange", acordar);
      void trava?.release().catch(() => {});
    };
  }, [corrida]);

  function comecar(minutos: number) {
    // O navegador só libera som a partir de um toque: o sino do começo abre o do fim.
    try {
      som.current ??= new AudioContext();
      void som.current.resume();
      tocarSino(som.current);
    } catch {
      som.current = null;
    }
    const total = minutos * 60_000;
    setResta(total);
    setCorrida({ total });
  }

  if (!corrida)
    return (
      <div className="mt-2 flex flex-wrap gap-2">
        {TEMPOS.map((m) => (
          <button key={m} type="button" aria-label={`Meditar por ${m} minutos`} onClick={() => comecar(m)} className="min-h-9 rounded-full border border-bronze/45 px-3.5 text-sm text-pergaminho/95 transition-colors hover:border-ouro hover:text-ouro">{m} min</button>
        ))}
      </div>
    );
  const s = Math.ceil(resta / 1000);
  return (
    <div className="surgir mt-2">
      <div className="flex items-center justify-between gap-3">
        <p role="timer" aria-label="Tempo que resta" className="font-titulo text-[1.5rem] text-ouro tabular-nums">{Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}</p>
        <button type="button" onClick={() => setCorrida(null)} className="min-h-9 px-2 text-sm text-cinza hover:text-pergaminho">Encerrar</button>
      </div>
      <span aria-hidden className="mt-1 block h-0.5 rounded-full bg-bronze/25"><span className="block h-full rounded-full bg-ouro transition-[width] duration-300 ease-linear" style={{ width: `${100 - (resta / corrida.total) * 100}%` }} /></span>
      <p className="mt-2 font-leitura text-[1.05rem] text-pergaminho/85 italic">Feche os olhos e siga a respiração.</p>
    </div>
  );
}
