"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { proximaAncora } from "@/lib/biblioteca/fila";
import { gravarVoz, lerVoz } from "@/lib/biblioteca/preferencias";
import { abafarTerra } from "@/lib/ressonancia/tocador";
import { pedirVoz, RITMO } from "@/lib/voz/espera";
import { textoParaFala } from "@/lib/voz/texto";
import { VOZ_PADRAO, type VozId } from "@/lib/voz/vozes";

type Trecho = { ancora: string; traducao: string };
type Preparo = { desde: number; previsto: number };
type Pronto = { tipo: "audio"; url: string } | { tipo: "vazio" } | { tipo: "simples" };

/**
 * Motor da narração de um capítulo: pede o MP3 de cada parágrafo à voz da Escola, toca em sequência e já busca o
 * seguinte. Se a rota recusa (cota, tráfego, falha), lê com a voz do navegador. 204 = parágrafo sem fala: pula.
 */
export function useNarracao(obra: string, trechos: Trecho[], idioma = "pt") {
  const [ativa, setAtiva] = useState<string | null>(null);
  const [tocando, setTocando] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [vozSimples, setVozSimples] = useState(false);
  const [fim, setFim] = useState(false);
  const [velocidade, setVelocidadeEstado] = useState(1);
  const [voz, setVoz] = useState<VozId>(VOZ_PADRAO);
  const vozRef = useRef<VozId>(VOZ_PADRAO);
  const audio = useRef<HTMLAudioElement | null>(null);
  const pedidos = useRef(new Map<string, Promise<Pronto>>());
  const urls = useRef<string[]>([]);
  const geracao = useRef(0);
  const velRef = useRef(1);
  /** Quando cada trecho foi pedido e quanto deve levar: é o que a barra de preparo mostra. */
  const preparos = useRef(new Map<string, Preparo>());
  const [preparo, setPreparo] = useState<Preparo | null>(null);
  const ritmo = useRef(RITMO);
  const tocarRef = useRef<(ancora: string) => Promise<void>>(async () => {});
  /** Qual motor está com o parágrafo atual: o MP3 da Escola, a voz do navegador, ou nenhum (carregando/parado). */
  const modo = useRef<"audio" | "fala" | null>(null);
  const ancoras = trechos.map((t) => t.ancora);

  const buscar = useCallback(
    (ancora: string, letras: number): Promise<Pronto> => {
      const ja = pedidos.current.get(ancora);
      if (ja) return ja;
      const desde = Date.now();
      preparos.current.set(ancora, { desde, previsto: Math.max(4000, letras * ritmo.current) });
      const p = (async (): Promise<Pronto> => {
        try {
          const res = await pedirVoz(`/api/voz/${obra}/${encodeURIComponent(ancora)}?voz=${vozRef.current}`, letras);
          if (res.status === 204) return { tipo: "vazio" };
          if (!res.ok || !(res.headers.get("content-type") ?? "").includes("audio")) return { tipo: "simples" };
          const url = URL.createObjectURL(await res.blob());
          // Só uma voz feita na hora ensina o ritmo: a que já estava gravada chega num instante.
          const levou = Date.now() - desde;
          if (levou > 3000 && letras > 60) ritmo.current = (ritmo.current + Math.min(400, levou / letras)) / 2;
          urls.current.push(url);
          return { tipo: "audio", url };
        } catch {
          // Demora ou rede: na próxima vez que este parágrafo tocar, tenta de novo.
          pedidos.current.delete(ancora);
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
      const letrasDe = (a: string) => trechos.find((t) => t.ancora === a)?.traducao.length ?? 0;
      const avancar = () => {
        if (minha !== geracao.current) return;
        if (seguinte) void tocarRef.current(seguinte);
        else {
          setTocando(false);
          setFim(true);
        }
      };
      const pedido = buscar(ancora, letrasDe(ancora));
      setPreparo(preparos.current.get(ancora) ?? null);
      const r = await pedido;
      if (minha !== geracao.current) return;
      setCarregando(false);
      if (seguinte) void buscar(seguinte, letrasDe(seguinte));
      if (r.tipo === "vazio") return avancar();
      if (r.tipo === "simples") {
        setVozSimples(true);
        const texto = textoParaFala(trechos.find((t) => t.ancora === ancora)?.traducao ?? "");
        if (!texto || typeof speechSynthesis === "undefined") return avancar();
        const fala = new SpeechSynthesisUtterance(texto);
        fala.lang = idioma === "pt" ? "pt-BR" : idioma;
        fala.rate = velRef.current;
        fala.onend = avancar;
        modo.current = "fala";
        speechSynthesis.speak(fala);
        return;
      }
      setVozSimples(false);
      audio.current ??= new Audio();
      const a = audio.current;
      a.src = r.url;
      a.playbackRate = velRef.current;
      a.onended = avancar;
      modo.current = "audio";
      a.play().catch(() => setTocando(false));
    },
    [ancoras, buscar, idioma, parar, trechos],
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

  /** Outra voz: o que já veio na voz antiga é esquecido, e o parágrafo em curso recomeça na nova. */
  const trocarVoz = useCallback(
    (v: VozId) => {
      if (v === vozRef.current) return;
      vozRef.current = v;
      setVoz(v);
      gravarVoz(v);
      pedidos.current.clear();
      if (!ativa) return;
      if (tocando) return void tocar(ativa);
      parar();
      modo.current = null;
    },
    [ativa, parar, tocando, tocar],
  );

  // Enquanto a voz lê, a música da Terra (se estiver ligada) fica baixinha atrás dela.
  useEffect(() => (tocando ? abafarTerra("baixo") : undefined), [tocando]);

  // A voz guardada no aparelho só se sabe depois de montar.
  useEffect(() => {
    vozRef.current = lerVoz();
    setVoz(vozRef.current);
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

  return { ativa, tocando, carregando, preparo, vozSimples, fim, velocidade, tocar, pausar, retomar, pular, setVelocidade, voz, trocarVoz };
}
