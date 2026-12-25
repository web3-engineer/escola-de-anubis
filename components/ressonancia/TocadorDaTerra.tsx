"use client";

import Link from "next/link";
import { useEffect } from "react";
import { IconePausar, IconeTocar } from "@/components/biblioteca/icones";
import { Botao } from "@/components/ui/Botao";
import { TerraComVolume } from "./VolumeDaTerra";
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

/** O botão que acompanha a pessoa: só existe depois que ela ligou a música. Segurado, abre o volume. */
export function BotaoDaTerra({ className = "", lugar }: { className?: string; lugar?: string }) {
  const { atual, tocando } = useTocador();
  if (!atual) return null;
  return <TerraComVolume lado="abaixo" lugar={lugar} className={className} rotulo={tocando ? "Pausar a música da Terra" : "Tocar a música da Terra"} />;
}

/** Na barra de leitura: a música da Terra atrás do texto, com ou sem a voz. Segurado, abre o volume. */
export function TerraNaLeitura({ className }: { className: string }) {
  const { tocando } = useTocador();
  return <TerraComVolume lado="acima" className={className} ligado={tocando} rotulo={tocando ? "Desligar a música da Terra" : "Ler com a música da Terra"} />;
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
