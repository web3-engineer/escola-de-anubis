import type { PostVisto } from "@/lib/forum/tipos";
import { NovosRelatos } from "./NovosRelatos";
import { Post } from "./Post";

export function Feed({ posts, espaco, vazio }: { posts: PostVisto[]; espaco: string; vazio: string }) {
  return (
    <div>
      <NovosRelatos espaco={espaco} />
      {posts.length ? (
        <ol className="space-y-5">
          {posts.map((p) => (
            <li key={p.id}><Post p={p} /></li>
          ))}
        </ol>
      ) : (
        <p className="font-leitura text-lg text-cinza italic">{vazio}</p>
      )}
    </div>
  );
}
