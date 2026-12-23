"use client";

import { useState } from "react";
import { Gravador } from "@/components/midia/Gravador";
import { IconeMicrofone, IconeTocar } from "@/components/midia/Icones";
import { Som } from "@/components/midia/Som";
import { Erro } from "@/components/ui/Campo";
import { MAX_PECAS } from "@/lib/forum/tipos";
import { REGRAS } from "@/lib/midia/regras";
import { IconeFoto, IconeMais } from "./Icones";
import type { AnexoNovo, useAnexos } from "./useAnexos";

function Andamento({ a }: { a: AnexoNovo }) {
  if (a.estado === "pronto") return null;
  if (a.estado === "falhou") return <span role="alert" className="anexo-andamento">{a.erro}</span>;
  const texto = a.estado === "preparando" ? "Preparando…" : a.tipo === "foto" ? "Subindo…" : `Subindo ${Math.round(a.parte * 100)}%`;
  return (
    <span role="status" className="anexo-andamento">
      <span>{texto}</span>
      <span aria-hidden className="anexo-trilho" data-esperando={a.estado === "preparando"}><i style={{ width: `${Math.round(a.parte * 100)}%` }} /></span>
    </span>
  );
}

/** Escolher fotos, vídeos e um áudio, ver cada um subir e tirar o que não quiser. */
export function Anexos({ a, nome, id = "anexos" }: { a: ReturnType<typeof useAnexos>; nome: string; id?: string }) {
  const [arrastando, setArrastando] = useState(false);
  const [gravando, setGravando] = useState(false);
  const cabe = a.pecas.length < MAX_PECAS;
  const rotulo = (p: AnexoNovo, i: number) => `${p.tipo === "video" ? "vídeo" : "foto"} ${i + 1}`;
  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setArrastando(true); }}
      onDragLeave={() => setArrastando(false)}
      onDrop={(e) => { e.preventDefault(); setArrastando(false); void a.anexar(e.dataTransfer.files); }}
    >
      <input type="hidden" name="anexos" value={JSON.stringify(a.anexos)} />
      <input id={id} type="file" accept="image/*,video/*" multiple disabled={!cabe} onChange={(e) => { void a.anexar([...(e.target.files ?? [])]); e.target.value = ""; }} className="peer sr-only" />
      {a.pecas.length === 0 ? (
        <label htmlFor={id} className={`publicar-foto ${arrastando ? "border-ouro!" : ""}`}>
          <span className="text-ouro [&_svg]:h-10 [&_svg]:w-10"><IconeFoto /></span>
          <span className="font-titulo text-lg text-pergaminho">Escolher fotos ou vídeos</span>
          <span className="max-w-72 text-sm text-balance text-cinza">Até {MAX_PECAS}, com vídeos de até {REGRAS.video.duracao}. O lugar onde foram feitos é apagado.</span>
        </label>
      ) : (
        <ul className="grid grid-cols-2 gap-2">
          {a.pecas.map((p, i) => (
            <li key={p.chave} className={`relative overflow-hidden rounded-xl bg-black/40 ${i === 0 ? "col-span-2" : ""}`}>
              {p.tipo === "foto" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.previa} alt={`Foto ${i + 1}`} className={`w-full object-cover ${i === 0 ? "max-h-[28rem]" : "aspect-square"}`} />
              ) : p.midia ? (
                <video src={p.midia.url} poster={p.midia.capa ?? undefined} controls playsInline preload="none" aria-label={`Vídeo ${i + 1}`} className={`w-full ${i === 0 ? "max-h-[28rem] min-h-52 object-contain" : "aspect-square object-cover"}`} />
              ) : (
                // Alguns aparelhos não abrem o próprio vídeo aqui: o desenho atrás continua dizendo que é um vídeo.
                <span className={`relative flex w-full items-center justify-center text-white/60 ${i === 0 ? "h-72" : "aspect-square"}`}>
                  <IconeTocar tamanho={44} />
                  <video src={`${p.previa}#t=0.1`} muted playsInline preload="metadata" aria-hidden tabIndex={-1} className="absolute inset-0 h-full w-full object-contain" />
                </span>
              )}
              <Andamento a={p} />
              <button type="button" onClick={() => a.remover(p.chave)} aria-label={`Tirar ${rotulo(p, i)}`} className="absolute top-2 right-2 flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-xl text-white">×</button>
            </li>
          ))}
          {cabe && (
            <li className={a.pecas.length === 1 ? "col-span-2" : ""}>
              <label htmlFor={id} className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-bronze/60 text-ouro hover:border-ouro ${a.pecas.length === 1 ? "h-14" : "aspect-square"}`}>
                <IconeMais /> Mais
              </label>
            </li>
          )}
        </ul>
      )}

      {a.audio ? (
        <div className="relative mt-3">
          {a.audio.midia ? (
            <Som audio={a.audio.midia} autor={nome} />
          ) : (
            <div className="som relative min-h-20 items-center pr-14">
              <span className="text-ouro"><IconeMicrofone tamanho={26} /></span>
              {a.audio.estado === "falhou" ? <span role="alert" className="text-pergaminho">{a.audio.erro}</span> : <span role="status" className="text-cinza">{a.audio.estado === "preparando" ? "Preparando o áudio…" : `Subindo o áudio ${Math.round(a.audio.parte * 100)}%`}</span>}
            </div>
          )}
          <button type="button" onClick={() => a.remover(a.audio!.chave)} className="mt-1 py-2 text-sm text-cinza hover:text-brasa">Tirar o áudio</button>
        </div>
      ) : gravando ? (
        <Gravador aoFechar={() => setGravando(false)} aoUsar={(f) => { setGravando(false); void a.anexar([f]); }} />
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={() => setGravando(true)} className="ficha gap-2"><IconeMicrofone tamanho={19} />Gravar áudio</button>
          <input id={`${id}-audio`} type="file" accept="audio/*" onChange={(e) => { void a.anexar([...(e.target.files ?? [])]); e.target.value = ""; }} className="peer sr-only" />
          <label htmlFor={`${id}-audio`} className="ficha">Escolher um áudio</label>
        </div>
      )}
      <Erro>{a.erro}</Erro>
    </div>
  );
}
