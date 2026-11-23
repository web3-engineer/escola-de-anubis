import Link from "next/link";
import { notFound } from "next/navigation";
import { Comentarios } from "@/components/forum/Comentarios";
import { Denunciar } from "@/components/forum/Denunciar";
import { Post } from "@/components/forum/Post";
import { apagarPost } from "@/lib/forum/acoes";
import { carregarPost } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Relato" };

export default async function PaginaPost({ params }: PageProps<"/forum/p/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const r = await carregarPost(s, id);
  if (!r) notFound();
  const voltar = r.post.espaco === "forum" ? "/forum" : `/alquimia/${r.post.espaco === "alquimia_a" ? "a" : "b"}`;
  return (
    <div>
      <Link href={voltar} className="text-sm text-cinza hover:text-pergaminho">← Voltar</Link>
      <div className="mt-4">
        <Post p={r.post} completo />
      </div>
      <div className="mt-3 flex gap-5">
        {r.post.meu ? (
          <form action={apagarPost.bind(null, r.post.id)}>
            <button type="submit" className="py-2 text-xs text-cinza hover:text-brasa">Apagar meu relato</button>
          </form>
        ) : (
          <Denunciar alvoTipo="post" alvoId={r.post.id} />
        )}
      </div>
      <Comentarios postId={r.post.id} comentarios={r.comentarios} />
    </div>
  );
}
