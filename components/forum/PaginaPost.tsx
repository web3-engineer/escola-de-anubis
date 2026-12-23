"use client";

import { useRouter } from "next/navigation";
import type { Comentario, PostVisto } from "@/lib/forum/tipos";
import { Post } from "./Post";

export function PaginaPost({ p, comentarios, voltar }: { p: PostVisto; comentarios: Comentario[]; voltar: string }) {
  const router = useRouter();
  return <Post p={p} comentarios={comentarios} aoApagar={() => router.replace(voltar)} />;
}
