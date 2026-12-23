"use client";

import Link from "next/link";
import type { PostVisto } from "@/lib/forum/tipos";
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
            <Link href={`/forum/p/${p.id}`} aria-label={p.texto ? p.texto.slice(0, 80) : "Abrir foto"} className="group block h-full">
              {p.fotos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={p.fotos[0].url} alt="" loading="lazy" className="h-full w-full object-cover transition-opacity group-hover:opacity-80" />
              ) : (
                <span className="publicacao-palavras na-grade" data-tipo={p.tipo}><span className="line-clamp-5 text-center font-leitura text-[0.92rem] leading-tight wrap-anywhere md:text-[1.1rem]">{p.texto}</span></span>
              )}
              {p.fotos.length > 1 && <span aria-hidden className="absolute top-1.5 right-1.5 text-white drop-shadow [&_svg]:h-5 [&_svg]:w-5"><IconeVarias /></span>}
            </Link>
          </li>
        ))}
      </ul>
      <FimDoFeed {...resto} />
    </>
  );
}
