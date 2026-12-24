"use client";

import Link from "next/link";
import { useEffect } from "react";
import { IconePausar, IconeTocar } from "@/components/biblioteca/icones";
import { IconeTerra } from "@/components/nav/icones";
import { Botao } from "@/components/ui/Botao";
import { abafarTerra, alternarTerra, atualizar, pausarTerra, useTocador } from "@/lib/ressonancia/tocador";

/** Mora na moldura da Escola: mantém a lista em dia, dá a vez aos vídeos e se cala quando a pessoa sai. */
export function CuidarDaTerra() {
  const { tocando } = useTocador();

  useEffect(() => {
    if (!tocando) return;
    const t = setInterval(() => void atualizar(), 60_000);
    return () => clearInterval(t);
  }, [tocando]);

  // Um vídeo ou áudio da página que comece com som: a música espera ele acabar.
  useEffect(() => {
    const vez = new Map<EventTarget, () => void>();
    const comecou = (e: Event) => {
      const m = e.target as HTMLMediaElement;
      if (!m.muted && m.volume > 0 && !vez.has(m)) vez.set(m, abafarTerra("cala"));
      if (m.muted) acabou(e);
    };
    const acabou = (e: Event) => {
      vez.get(e.target!)?.();
      vez.delete(e.target!);
    };
    // Um vídeo que saiu da página não avisa que parou.
    const sumidos = setInterval(() => vez.forEach((volta, m) => (m as HTMLElement).isConnected || (volta(), vez.delete(m))), 1500);
    const eventos = [["play", comecou], ["volumechange", (e: Event) => !(e.target as HTMLMediaElement).paused && comecou(e)], ["pause", acabou], ["ended", acabou], ["emptied", acabou]] as const;
    eventos.forEach(([n, f]) => document.addEventListener(n, f, true));
    return () => {
      clearInterval(sumidos);
      eventos.forEach(([n, f]) => document.removeEventListener(n, f, true));
      vez.forEach((volta) => volta());
    };
  }, []);

  useEffect(() => pausarTerra, []);
  return null;
}

/** O botão que acompanha a pessoa: só existe depois que ela ligou a música. */
export function BotaoDaTerra({ className = "" }: { className?: string }) {
  const { atual, tocando } = useTocador();
  if (!atual) return null;
  return (
    <button type="button" onClick={alternarTerra} aria-label={tocando ? "Pausar a música da Terra" : "Tocar a música da Terra"} title={atual.titulo} data-tocando={tocando} className={`terra-botao flex items-center justify-center text-ouro ${className}`}>
      <IconeTerra tamanho={22} />
    </button>
  );
}

/** Na barra de leitura: a música da Terra atrás do texto, com ou sem a voz. */
export function TerraNaLeitura({ className }: { className: string }) {
  const { tocando } = useTocador();
  const rotulo = tocando ? "Desligar a música da Terra" : "Ler com a música da Terra";
  return (
    <button type="button" onClick={alternarTerra} aria-pressed={tocando} aria-label={rotulo} title={rotulo} data-tocando={tocando} className={`terra-botao ${className}`}>
      <IconeTerra tamanho={22} />
    </button>
  );
}

export function BotaoOuvir() {
  const { tocando } = useTocador();
  return (
    <Botao type="button" onClick={alternarTerra}>
      {tocando ? <IconePausar tamanho={18} /> : <IconeTocar tamanho={18} />}
      {tocando ? "Pausar a música" : "Ouvir a Terra agora"}
    </Botao>
  );
}

/** Um convite curto, para outras páginas: toca ali mesmo e leva à leitura completa. */
export function OuvirTerra() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <BotaoOuvir />
      <Link href="/ressonancia" className="py-2 text-ouro underline-offset-4 hover:underline">Ver a leitura completa</Link>
    </div>
  );
}
