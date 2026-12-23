"use client";

import { useState } from "react";
import { CANAL_URL, tituloLimpo, type Video } from "@/lib/estudos/youtube";
import { PlayerYoutube } from "./PlayerYoutube";

const VISIVEIS = 4;
const data = (iso: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "numeric", month: "short" }).format(new Date(iso));

/**
 * Vídeos do canal: a seção começa recolhida (uma linha) ou, com `jaAberta`, à mostra; aberta, traz uma lista
 * compacta e o player só carrega no vídeo que a pessoa abriu. O vídeo vindo de um aviso já abre tudo.
 */
export function VideosCanal({ videos, videoSelecionado, jaAberta = false }: { videos: Video[]; videoSelecionado?: string; jaAberta?: boolean }) {
  const selecionado = videos.some((v) => v.id === videoSelecionado) ? videoSelecionado : undefined;
  const [aberta, setAberta] = useState(jaAberta || Boolean(selecionado));
  const [tocando, setTocando] = useState<string | undefined>(selecionado);
  const [todos, setTodos] = useState(selecionado ? videos.findIndex((v) => v.id === selecionado) >= VISIVEIS : false);

  if (videos.length === 0) {
    return (
      <section id="videos" className="vidro scroll-mt-28 p-4 md:scroll-mt-20">
        <p className="font-leitura text-lg text-cinza">
          Os vídeos não estão disponíveis agora. <a href={CANAL_URL} target="_blank" rel="noreferrer" className="text-ouro underline-offset-4 hover:underline">Visitar o canal ↗</a>
        </p>
      </section>
    );
  }

  const lista = todos ? videos : videos.slice(0, VISIVEIS);
  const recente = tituloLimpo(videos[0]!.titulo);
  return (
    <details id="videos" open={aberta} onToggle={(e) => setAberta(e.currentTarget.open)} className="vidro group scroll-mt-28 md:scroll-mt-20">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        <span aria-hidden className="text-ouro transition-transform group-open:rotate-90">›</span>
        <span className="min-w-0 flex-1">
          <span className="block text-xs tracking-[0.16em] text-bronze">CANAL DA ESCOLA · {videos.length} vídeos</span>
          <span className="block font-titulo text-ouro">Vídeos e reflexões</span>
          <span className="block truncate text-sm text-cinza">Mais recente: {recente}</span>
        </span>
      </summary>
      <div className="space-y-2 px-4 pb-4">
        <ul className="divide-y divide-bronze/20">
          {lista.map((v) => {
            const aberto = tocando === v.id;
            return (
              <li key={v.id} data-video={v.id} className="py-2">
                <button
                  type="button"
                  aria-expanded={aberto}
                  onClick={() => setTocando(aberto ? undefined : v.id)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} alt="" loading="lazy" className="h-12 w-20 shrink-0 rounded border border-bronze/30 object-cover" />
                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 font-leitura text-lg leading-snug text-pergaminho">{tituloLimpo(v.titulo)}</span>
                    <span className="text-xs text-cinza">{data(v.publicado)} · {aberto ? "fechar" : "assistir aqui"}</span>
                  </span>
                </button>
                {aberto && <div className="mt-3"><PlayerYoutube id={v.id} titulo={tituloLimpo(v.titulo)} /></div>}
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          {!todos && videos.length > VISIVEIS ? (
            <button type="button" onClick={() => setTodos(true)} className="text-sm text-ouro underline-offset-4 hover:underline">Mostrar mais ({videos.length - VISIVEIS})</button>
          ) : <span />}
          <a href={CANAL_URL} target="_blank" rel="noreferrer" className="text-sm text-ouro underline-offset-4 hover:underline">Visitar o canal ↗</a>
        </div>
      </div>
    </details>
  );
}
