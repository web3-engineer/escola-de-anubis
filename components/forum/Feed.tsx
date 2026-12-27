"use client";

import type { FiltroFeed, PostVisto } from "@/lib/forum/tipos";
import { NovosRelatos } from "./NovosRelatos";
import { Post } from "./Post";
import { useMaisPosts } from "./useMaisPosts";

export function FimDoFeed({ fim, erro, acabou, tentar }: Pick<ReturnType<typeof useMaisPosts>, "fim" | "erro" | "acabou" | "tentar">) {
  if (acabou) return null;
  return (
    <div ref={fim} className="py-6 text-center text-sm text-cinza">
      {erro ? <button type="button" onClick={tentar} className="text-ouro hover:underline">Não carregou. Tentar de novo</button> : "Trazendo mais…"}
    </div>
  );
}

export function Feed({ posts: iniciais, vazio, vozes, ...filtro }: FiltroFeed & { posts: PostVisto[]; vazio: string; /** Com `aba="casa"`: de quem são as publicações. */ vozes?: string[] }) {
  const { posts, tirar, ...resto } = useMaisPosts(iniciais, filtro);
  return (
    <div className="feed">
      {/* Em "Seguindo" não dá para saber, sem perguntar, de quem é a publicação nova. */}
      {filtro.aba !== "seguindo" && <NovosRelatos espaco={filtro.espaco} tema={filtro.tema} autores={filtro.autor ? [filtro.autor] : vozes} />}
      {posts.length ? (
        <ol className="space-y-3">
          {posts.map((p) => <li key={p.id}><Post p={p} temaAtual={filtro.tema} seguindo={filtro.aba === "seguindo"} aoApagar={() => tirar(p.id)} /></li>)}
        </ol>
      ) : (
        <p className="py-6 text-center font-leitura text-lg text-balance text-cinza italic">{vazio}</p>
      )}
      <FimDoFeed {...resto} />
    </div>
  );
}
