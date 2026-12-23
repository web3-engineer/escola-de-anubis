"use client";

import { useEffect, useRef, useState } from "react";
import { REGRAS, relogio } from "@/lib/midia/regras";
import { IconeMicrofone } from "./Icones";

const FORMATOS = ["audio/mp4", "audio/webm;codecs=opus", "audio/webm", "audio/ogg"];
const TRACOS = 32;

/** Grava a voz no próprio aparelho: gravar, parar, ouvir e só então usar. */
export function Gravador({ aoUsar, aoFechar }: { aoUsar: (f: File) => void; aoFechar: () => void }) {
  const [fase, setFase] = useState<"pedindo" | "gravando" | "pronto" | "erro">("pedindo");
  const [recado, setRecado] = useState("");
  const [em, setEm] = useState(0);
  const [niveis, setNiveis] = useState<number[]>(() => Array.from({ length: TRACOS }, () => 6));
  const [feito, setFeito] = useState<{ arquivo: File; url: string } | null>(null);
  const [vez, setVez] = useState(0);
  const gravando = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    let vivo = true;
    let faixa: MediaStream | undefined, ouvido: AudioContext | undefined, relogioId: ReturnType<typeof setInterval> | undefined;
    const soltar = () => { clearInterval(relogioId); faixa?.getTracks().forEach((t) => t.stop()); void ouvido?.close().catch(() => {}); };
    (async () => {
      try {
        if (!navigator.mediaDevices || typeof MediaRecorder === "undefined") throw new DOMException("", "NotSupportedError");
        faixa = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
        if (!vivo) return soltar();
        const tipo = FORMATOS.find((f) => MediaRecorder.isTypeSupported(f));
        const g = new MediaRecorder(faixa, { ...(tipo ? { mimeType: tipo } : {}), audioBitsPerSecond: 96_000 });
        const partes: Blob[] = [];
        g.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
        g.onstop = () => {
          soltar();
          if (!vivo) return;
          const base = (g.mimeType || "audio/webm").split(";")[0]!;
          const arquivo = new File(partes, `voz.${base.endsWith("mp4") ? "m4a" : "webm"}`, { type: base });
          if (!arquivo.size) { setRecado("Não chegou som do microfone. Tente de novo."); setFase("erro"); return; }
          setFeito({ arquivo, url: URL.createObjectURL(arquivo) });
          setFase("pronto");
        };
        // A ligação que chega ou o microfone que sai encerram a gravação sem perder o que já foi dito.
        faixa.getAudioTracks()[0]!.onended = () => { if (g.state !== "inactive") g.stop(); };
        ouvido = new AudioContext();
        const medidor = ouvido.createAnalyser();
        medidor.fftSize = 512;
        ouvido.createMediaStreamSource(faixa).connect(medidor);
        const dados = new Uint8Array(medidor.fftSize);
        g.start(1000);
        gravando.current = g;
        const inicio = performance.now();
        setFase("gravando");
        relogioId = setInterval(() => {
          medidor.getByteTimeDomainData(dados);
          const pico = dados.reduce((m, v) => Math.max(m, Math.abs(v - 128)), 0) / 128;
          setNiveis((n) => [...n.slice(1), Math.max(6, Math.min(100, Math.round(pico * 160)))]);
          const s = (performance.now() - inicio) / 1000;
          setEm(s);
          if (s >= REGRAS.audio.segundos && g.state !== "inactive") g.stop();
        }, 100);
      } catch (e) {
        soltar();
        if (!vivo) return;
        const nome = e instanceof DOMException ? e.name : "";
        setRecado(nome === "NotAllowedError" ? "O microfone está bloqueado. Libere o microfone para este site nas permissões do navegador." : nome === "NotFoundError" ? "Não encontrei microfone neste aparelho." : "Este navegador não grava áudio. Escolha um arquivo.");
        setFase("erro");
      }
    })();
    return () => { vivo = false; if (gravando.current?.state === "recording") gravando.current.stop(); soltar(); };
  }, [vez]);
  useEffect(() => () => { if (feito) URL.revokeObjectURL(feito.url); }, [feito]);

  const deNovo = () => { setFeito(null); setEm(0); setNiveis(Array.from({ length: TRACOS }, () => 6)); setFase("pedindo"); setVez((v) => v + 1); };
  return (
    <div className="gravador" role="group" aria-label="Gravar áudio">
      {fase === "erro" ? (
        <p role="alert" className="font-leitura text-lg text-pergaminho">{recado}</p>
      ) : fase === "pronto" && feito ? (
        <audio src={feito.url} controls className="w-full" />
      ) : (
        <div className="flex items-center gap-4">
          <span className="gravador-ponto" data-ligado={fase === "gravando"}><IconeMicrofone tamanho={22} /></span>
          <span aria-hidden className="gravador-niveis">{niveis.map((n, i) => <i key={i} style={{ height: `${n}%` }} />)}</span>
          <span role="timer" className="w-14 text-right text-pergaminho tabular-nums">{fase === "pedindo" ? "…" : relogio(em)}</span>
        </div>
      )}
      {fase === "pedindo" && <p role="status" className="mt-2 text-sm text-cinza">Permita o microfone para começar.</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        {fase === "gravando" && <button type="button" onClick={() => gravando.current?.stop()} className="ficha" data-ativa="true">Parar</button>}
        {fase === "pronto" && feito && <button type="button" onClick={() => aoUsar(feito.arquivo)} className="ficha" data-ativa="true">Usar este áudio</button>}
        {(fase === "pronto" || fase === "erro") && <button type="button" onClick={deNovo} className="ficha">{fase === "erro" ? "Tentar de novo" : "Gravar outra vez"}</button>}
        <button type="button" onClick={aoFechar} className="px-3 py-2 text-sm text-cinza hover:text-pergaminho">Cancelar</button>
      </div>
    </div>
  );
}
