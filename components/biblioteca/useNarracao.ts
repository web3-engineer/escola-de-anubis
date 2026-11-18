"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { proximaAncora } from "@/lib/biblioteca/fila";
import { textoParaFala } from "@/lib/voz/texto";

type Trecho = { ancora: string; traducao: string };
type Pronto = { tipo: "audio"; url: string } | { tipo: "vazio" } | { tipo: "simples" };

/**
 * Motor da narração de um capítulo: pede o MP3 de cada parágrafo à rota da voz (Leda), toca em sequência e já busca o
 * seguinte. Se a rota recusa (cota, tráfego, falha), lê com a voz do navegador. 204 = parágrafo sem fala: pula.
 */
export function useNarracao(obra: string, trechos: Trecho[]) {
  const [ativa, setAtiva] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [vozSimples, setVozSimples] = useState(false);
  const [fim, setFim] = useState(false);
  const [velocidade, setVelocidadeEstado] = useState(1);
  const audio = useRef<HTMLAudioElement | null>(null);
  const pedidos = useRef(new Map<string, Promise<Pronto>>());
  const urls = useRef<string[]>([]);
  const geracao = useRef(0);
  const velRef = useRef(1);
  const tocarRef = useRef<(ancora: string) => Promise<void>>(async () => {});
  /** Qual motor está com o parágrafo atual: o MP3 da Leda, a voz do navegador, ou nenhum (carregando/parado). */
  const modo = useRef<"audio" | "fala" | null>(null);
  const ancoras = trechos.map((t) => t.ancora);

  const buscar = useCallback(
    (ancora: string): Promise<Pronto> => {
      const ja = pedidos.current.get(ancora);
      if (ja) return ja;
      const p = (async (): Promise<Pronto> => {
        try {
          const res = await fetch(`/api/voz/${obra}/${encodeURIComponent(ancora)}`, { signal: AbortSignal.timeout(60_000) });
          if (res.status === 204) return { tipo: "vazio" };
          if (!res.ok || !(res.headers.get("content-type") ?? "").includes("audio")) return { tipo: "simples" };
          const url = URL.createObjectURL(await res.blob());
          urls.current.push(url);
          return { tipo: "audio", url };
        } catch {
          return { tipo: "simples" };
        }
      })();
      pedidos.current.set(ancora, p);
      return p;
    },
    [obra],
  );

  const parar = useCallback(() => {
    audio.current?.pause();
    if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  }, []);

  const tocar = useCallback(
    async (ancora: string) => {
      const minha = ++geracao.current;
      parar();
      modo.current = null;
      setAtiva(ancora);
      setFim(false);
      setTocando(true);
      setCarregando(true);
      const seguinte = proximaAncora(ancoras, ancora);
      const avancar = () => {
        if (minha !== geracao.current) return;
        if (seguinte) void tocarRef.current(seguinte);
        else {
          setTocando(false);
          setFim(true);
        }
      };
      const r = await buscar(ancora);
      if (minha !== geracao.current) return;
      setCarregando(false);
      if (seguinte) void buscar(seguinte);
      if (r.tipo === "vazio") return avancar();
      if (r.tipo === "simples") {
        setVozSimples(true);
        const texto = textoParaFala(trechos.find((t) => t.ancora === ancora)?.traducao ?? "");
        if (!texto || typeof speechSynthesis === "undefined") return avancar();
        const fala = new SpeechSynthesisUtterance(texto);
        fala.lang = "pt-BR";
        fala.rate = velRef.current;
        fala.onend = avancar;
        modo.current = "fala";
        speechSynthesis.speak(fala);
        return;
      }
      audio.current ??= new Audio();
      const a = audio.current;
      a.src = r.url;
      a.playbackRate = velRef.current;
      a.onended = avancar;
      modo.current = "audio";
      a.play().catch(() => setTocando(false));
    },
    [ancoras, buscar, parar, trechos],
  );
  useEffect(() => {
    tocarRef.current = tocar;
  }, [tocar]);

  const pausar = useCallback(() => {
    if (modo.current === "audio") audio.current?.pause();
    else if (modo.current === "fala") speechSynthesis.pause();
    // Ainda preparando: cancela, para o áudio não começar sozinho depois; retomar recomeça este parágrafo.
    else geracao.current++;
    setCarregando(false);
    setTocando(false);
  }, []);

  const retomar = useCallback(() => {
    if (!ativa) return void tocar(ancoras[0]!);
    if (modo.current === "audio" && audio.current) void audio.current.play();
    else if (modo.current === "fala") speechSynthesis.resume();
    else return void tocar(ativa);
    setTocando(true);
  }, [ativa, ancoras, tocar]);

  const pular = useCallback(
    (d: 1 | -1) => {
      const i = ativa ? ancoras.indexOf(ativa) : -1;
      const alvo = ancoras[Math.min(ancoras.length - 1, Math.max(0, i + d))];
      if (alvo) void tocar(alvo);
    },
    [ativa, ancoras, tocar],
  );

  const setVelocidade = useCallback((v: number) => {
    velRef.current = v;
    setVelocidadeEstado(v);
    if (audio.current) audio.current.playbackRate = v;
  }, []);

  useEffect(() => {
    const lista = urls.current;
    const ger = geracao;
    return () => {
      ger.current++;
      audio.current?.pause();
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
      lista.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

  return { ativa, tocando, carregando, vozSimples, fim, velocidade, tocar, pausar, retomar, pular, setVelocidade };
}
