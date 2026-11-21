import "server-only";
import type { criarClienteServidor } from "@/lib/supabase/servidor";
import type { PaginaCaderno } from "./tipos";

type Sb = Awaited<ReturnType<typeof criarClienteServidor>>;
const COLUNAS = "id, texto, contexto, criado_em, atualizado_em";

/** Páginas do membro escritas sobre um verbete (casa tipo + slug: `liber-al` é verbete e livro). */
export async function notasSobreVerbete(sb: Sb, uid: string, slug: string): Promise<PaginaCaderno[]> {
  const { data } = await sb.from("caderno_paginas").select(COLUNAS).eq("user_id", uid).eq("contexto->>tipo", "verbete").eq("contexto->>slug", slug).order("criado_em", { ascending: false });
  return (data ?? []) as PaginaCaderno[];
}

/** Páginas sobre um livro: com `cap`, só as daquele capítulo (capítulo ou trecho); sem, todas as da obra. */
export async function notasSobreObra(sb: Sb, uid: string, obra: string, cap?: number): Promise<PaginaCaderno[]> {
  let q = sb.from("caderno_paginas").select(COLUNAS).eq("user_id", uid).eq("contexto->>slug", obra);
  q = cap === undefined ? q.in("contexto->>tipo", ["livro", "capitulo", "trecho"]) : q.in("contexto->>tipo", ["capitulo", "trecho"]).eq("contexto->>cap", String(cap));
  const { data } = await q.order("criado_em", { ascending: false });
  return (data ?? []) as PaginaCaderno[];
}

/** Uma página do próprio membro (para levar ao Fórum). */
export async function lerPagina(sb: Sb, uid: string, id: string): Promise<PaginaCaderno | null> {
  const { data } = await sb.from("caderno_paginas").select(COLUNAS).eq("id", id).eq("user_id", uid).maybeSingle<PaginaCaderno>();
  return data ?? null;
}

/** Todas as páginas, mais recentes primeiro (índice "Meu caderno"). */
export async function todasAsPaginas(sb: Sb, uid: string): Promise<PaginaCaderno[]> {
  const { data } = await sb.from("caderno_paginas").select(COLUNAS).eq("user_id", uid).order("criado_em", { ascending: false });
  return (data ?? []) as PaginaCaderno[];
}
