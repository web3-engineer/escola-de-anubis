"use client";

import { useEffect, useRef, useState } from "react";
import { picoAudivel } from "@/lib/escuta/analise";
import { Botao } from "@/components/ui/Botao";
import { pausarTerra } from "@/lib/ressonancia/tocador";

type Estado = "pronta" | "pedindo" | "ouvindo" | "resultado" | "erro";
type Sessao = { contexto: AudioContext; fluxo: MediaStream | null; quadro: number; encerrada: boolean };

function encerrar(s: Sessao) {
  s.encerrada = true;
  cancelAnimationFrame(s.quadro);
  s.fluxo?.getTracks().forEach((faixa) => faixa.stop());
  if (s.contexto.state !== "closed") void s.contexto.close().catch(() => {});
}

/** O microfone é usado por poucos segundos; só o tom sintetizado chega aos alto-falantes. */
export function Escuta() {
  const [estado, setEstado] = useState<Estado>("pronta");
  const [mensagem, setMensagem] = useState("");
  const [hz, setHz] = useState<number | null>(null);
  const [volume, setVolume] = useState(35);
  const sessao = useRef<Sessao | null>(null);
  const saida = useRef<GainNode | null>(null);

  useEffect(() => {
    const aoOcultar = () => {
      if (document.hidden && sessao.current) {
        encerrar(sessao.current);
        sessao.current = null;
        setEstado("pronta");
        setMensagem("A escuta foi interrompida. Toque em começar para tentar de novo.");
      }
    };
    document.addEventListener("visibilitychange", aoOcultar);
    return () => {
      document.removeEventListener("visibilitychange", aoOcultar);
      if (sessao.current) encerrar(sessao.current);
      sessao.current = null;
    };
  }, []);

  function parar() {
    if (sessao.current) encerrar(sessao.current);
    sessao.current = null;
    saida.current = null;
    setEstado("pronta");
    setMensagem("");
  }

  async function comecar() {
    if (sessao.current) { encerrar(sessao.current); sessao.current = null; }
    setHz(null);
    setMensagem("");
    saida.current = null;
    if (!navigator.mediaDevices?.getUserMedia || !window.AudioContext) {
      setEstado("erro");
      setMensagem("Este navegador não disponibiliza o microfone para a escuta. Tente abrir a Escola em outro navegador ou aparelho.");
      return;
    }
    let s: Sessao | null = null;
    try {
      s = { contexto: new AudioContext(), fluxo: null, quadro: 0, encerrada: false };
      sessao.current = s;
      setEstado("pedindo");
      pausarTerra();
      // A ativação do áudio começa no toque, antes de esperar a permissão.
      const ativacao = s.contexto.resume().then(() => true, () => false);
      const fluxo = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false }, video: false });
      if (s.encerrada) { fluxo.getTracks().forEach((faixa) => faixa.stop()); return; }
      s.fluxo = fluxo;
      if (!await ativacao) throw new Error("Áudio indisponível");
      if (s.encerrada) return;
      const entrada = s.contexto.createMediaStreamSource(fluxo);
      const analisador = s.contexto.createAnalyser();
      analisador.fftSize = 4096;
      analisador.smoothingTimeConstant = 0;
      entrada.connect(analisador);
      const dados = new Float32Array(analisador.frequencyBinCount);
      let melhor: { hz: number; intensidade: number } | null = null;
      const inicio = performance.now();
      const ativa = s;
      setEstado("ouvindo");
      function medir(agora: number) {
        if (ativa.encerrada) return;
        analisador.getFloatFrequencyData(dados);
        const pico = picoAudivel(dados, ativa.contexto.sampleRate, analisador.fftSize);
        if (pico && (!melhor || pico.intensidade > melhor.intensidade)) melhor = pico;
        if (agora - inicio < 4000) { ativa.quadro = requestAnimationFrame(medir); return; }
        entrada.disconnect();
        fluxo.getTracks().forEach((faixa) => faixa.stop());
        ativa.fluxo = null;
        if (!melhor) {
          encerrar(ativa);
          sessao.current = null;
          setEstado("erro");
          setMensagem("Não ouvimos um som claro. Tente de novo em um lugar silencioso, aproximando a pedra do microfone.");
          return;
        }
        const frequencia = melhor.hz;
        setHz(frequencia);
        setEstado("resultado");
        const ganho = ativa.contexto.createGain();
        const t = ativa.contexto.currentTime;
        ganho.gain.setValueAtTime(0, t);
        ganho.gain.linearRampToValueAtTime(0.06 * volume / 100, t + 1.5);
        ganho.connect(ativa.contexto.destination);
        saida.current = ganho;
        for (const [multiplicador, forca] of [[1, 1], [1.5, 0.22]] as const) {
          const oscilador = ativa.contexto.createOscillator();
          const camada = ativa.contexto.createGain();
          oscilador.type = "sine";
          oscilador.frequency.value = frequencia * multiplicador;
          camada.gain.value = forca;
          oscilador.connect(camada).connect(ganho);
          oscilador.start(t);
        }
      }
      s.quadro = requestAnimationFrame(medir);
    } catch (erro) {
      if (s && sessao.current !== s) return;
      if (sessao.current) { encerrar(sessao.current); sessao.current = null; }
      const nome = erro instanceof Error ? erro.name : "";
      setEstado("erro");
      setMensagem(nome === "NotAllowedError" || nome === "PermissionDeniedError" ? "Precisamos da permissão para usar o microfone. Libere o acesso nas configurações do navegador e tente novamente." : "Não foi possível usar o microfone agora. Confira o aparelho e tente novamente.");
    }
  }

  const ocupado = estado === "pedindo" || estado === "ouvindo";
  return <div className="vidro space-y-6 p-6 sm:p-8">
    <div className="space-y-2">
      <h2 className="font-titulo text-xl text-ouro">Prepare a escuta</h2>
      <p className="font-leitura text-lg text-pergaminho/90">Em um lugar silencioso, aproxime a pedra do microfone. Toque-a levemente sem danificá-la enquanto o app estiver ouvindo.</p>
      <p className="font-leitura text-base text-cinza">O microfone funciona por quatro segundos. O áudio é analisado no aparelho e não é gravado nem enviado. O som continua enquanto a página estiver visível, até você parar a escuta.</p>
    </div>
    <label className="block font-leitura text-lg text-pergaminho">Volume do tom: {volume}%
      <input className="mt-2 block w-full accent-ouro" type="range" min="0" max="100" value={volume} onChange={(e) => { const v = Number(e.target.value); setVolume(v); if (saida.current && sessao.current) saida.current.gain.setTargetAtTime(0.06 * v / 100, sessao.current.contexto.currentTime, 0.05); }} disabled={ocupado} />
    </label>
    <div className="flex flex-wrap items-center gap-4">
      {ocupado ? <Botao type="button" variante="sutil" onClick={parar}>Cancelar escuta</Botao> : <><Botao type="button" onClick={() => void comecar()}>{hz ? "Escutar novamente" : "Começar escuta"}</Botao>{estado === "resultado" && <Botao type="button" variante="sutil" onClick={parar}>Parar som</Botao>}</>}
      <p role="status" aria-live="polite" className="font-leitura text-lg text-pergaminho">{estado === "pedindo" ? "Aguardando permissão para o microfone…" : estado === "ouvindo" ? "Ouvindo por quatro segundos… toque a pedra agora." : estado === "resultado" && hz ? `Som ambiente criado a partir do pico captado: ${hz} Hz.` : mensagem}</p>
    </div>
  </div>;
}
