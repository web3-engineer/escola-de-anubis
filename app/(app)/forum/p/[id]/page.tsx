import Link from "next/link";
import { notFound } from "next/navigation";
import { PaginaPost } from "@/components/forum/PaginaPost";
import { carregarPost, vozesDoFeed } from "@/lib/forum/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Publicação" };

export default async function Publicacao({ params }: PageProps<"/forum/p/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const r = await carregarPost(s, id);
  if (!r) notFound();
  const voltar = r.post.espaco === "forum" ? ((await vozesDoFeed(s)).includes(r.post.autor.id) ? "/forum" : `/membro/${r.post.autor.id}`) : `/alquimia/${r.post.espaco === "alquimia_a" ? "a" : "b"}`;
  return (
    <div className="mx-auto max-w-[34rem]">
      <Link href={voltar} className="mb-4 inline-block text-sm text-cinza hover:text-pergaminho">← Voltar</Link>
      <PaginaPost p={r.post} comentarios={r.comentarios} voltar={voltar} />
    </div>
  );
}
