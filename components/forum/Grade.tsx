"use client";

import Link from "next/link";
import { IconeTocar } from "@/components/midia/Icones";
import type { PostVisto } from "@/lib/forum/tipos";
import { relogio } from "@/lib/midia/regras";
import { FimDoFeed } from "./Feed";
import { IconeVarias } from "./Icones";
import { useMaisPosts } from "./useMaisPosts";

/** O mural do perfil: três por linha, a foto ou as palavras. */
export function Grade({ posts: iniciais, autor, vazio }: { posts: PostVisto[]; autor: string; vazio: string }) {
  const { posts, ...resto } = useMaisPosts(iniciais, { espaco: "forum", autor });
  if (posts.length === 0) return <p className="py-10 text-center font-leitura text-lg text-cinza italic">{vazio}</p>;
  return (
    <>
      <ul className="-mx-5 grid grid-cols-3 gap-0.5 md:mx-0 md:gap-1.5">
        {posts.map((p) => (
          <li key={p.id} className="relative aspect-square overflow-hidden md:rounded-md">
            <Link href={`/forum/p/${p.id}`} aria-label={p.texto ? p.texto.slice(0, 80) : p.pecas[0] ? `Abrir ${p.pecas[0].tipo === "video" ? "vídeo" : "foto"}` : "Abrir áudio"} className="group block h-full">
              {p.pecas[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={(p.pecas[0].tipo === "video" ? p.pecas[0].capa : null) ?? p.pecas[0].url} alt="" loading="lazy" className="h-full w-full object-cover transition-opacity group-hover:opacity-80" />
              ) : p.audio ? (
                <span className="publicacao-palavras na-grade" data-tipo={p.tipo}>
                  <span aria-hidden className="grade-onda">{p.audio.onda.filter((_, i) => i % 3 === 0).map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</span>
                  <span className="mt-2 text-center text-xs">{relogio(p.audio.duracao)}</span>
                </span>
              ) : (
                <span className="publicacao-palavras na-grade" data-tipo={p.tipo}><span className="line-clamp-5 text-center font-leitura text-[0.92rem] leading-tight wrap-anywhere md:text-[1.1rem]">{p.texto}</span></span>
              )}
              {(p.pecas.length > 1 || p.pecas[0]?.tipo === "video") && <span aria-hidden className="absolute top-1.5 right-1.5 text-white drop-shadow [&_svg]:h-5 [&_svg]:w-5">{p.pecas.length > 1 ? <IconeVarias /> : <IconeTocar />}</span>}
            </Link>
          </li>
        ))}
      </ul>
      <FimDoFeed {...resto} />
    </>
  );
}
