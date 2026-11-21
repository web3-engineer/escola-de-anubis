"use server";

import { z } from "zod";
import { exigirMembro } from "@/lib/sessao";
import { resolverContexto } from "./contexto";
import { decidirGravacao } from "./gravacao";
import { LIMITE_PAGINA, PREFIXO_COPIA, type PaginaCaderno } from "./tipos";

const COLUNAS = "id, texto, contexto, criado_em, atualizado_em";
const ERRO = "Não consegui guardar a página.";

/** Todas as páginas do membro, da primeira à última (o RLS garante que são só dele). */
export async function listarPaginas(): Promise<PaginaCaderno[]> {
  const s = await exigirMembro();
  const { data } = await s.supabase.from("caderno_paginas").select(COLUNAS).eq("user_id", s.user.id).order("criado_em", { ascending: true });
  return (data ?? []) as PaginaCaderno[];
}

const Entrada = z.object({
  id: z.string().uuid(),
  texto: z.string().max(LIMITE_PAGINA, "A página passou de 20.000 caracteres."),
  caminho: z.string().max(300).nullable(),
  ancora: z.string().max(300).nullable(),
  saindo: z.boolean(),
  rascunhoDe: z.iso.datetime({ offset: true }).nullable(),
});
export type EntradaSalvar = z.infer<typeof Entrada>;
export type ResultadoSalvar = { ok: true; pagina: PaginaCaderno | null; copia?: PaginaCaderno } | { ok: false; erro: string };

/** Grava uma página: cria, atualiza, remove a esvaziada ou guarda o rascunho conflitante como cópia. */
export async function salvarPagina(e: EntradaSalvar): Promise<ResultadoSalvar> {
  const s = await exigirMembro();
  const v = Entrada.safeParse(e);
  if (!v.success) return { ok: false, erro: v.error.issues[0]?.message ?? ERRO };
  const d = v.data;
  const tabela = () => s.supabase.from("caderno_paginas");

  const { data: existente, error: erroLeitura } = await tabela().select(COLUNAS).eq("id", d.id).eq("user_id", s.user.id).maybeSingle<PaginaCaderno>();
  if (erroLeitura) return { ok: false, erro: ERRO };

  switch (decidirGravacao(existente, d)) {
    case "nada":
      return { ok: true, pagina: existente };
    case "inserir": {
      const contexto = d.caminho ? resolverContexto(d.caminho, d.ancora) : null;
      const { data, error } = await tabela().insert({ id: d.id, user_id: s.user.id, texto: d.texto, contexto }).select(COLUNAS).single<PaginaCaderno>();
      return error ? { ok: false, erro: ERRO } : { ok: true, pagina: data };
    }
    case "atualizar": {
      const { data, error } = await tabela().update({ texto: d.texto }).eq("id", d.id).eq("user_id", s.user.id).select(COLUNAS).single<PaginaCaderno>();
      return error ? { ok: false, erro: ERRO } : { ok: true, pagina: data };
    }
    case "remover": {
      const { error } = await tabela().delete().eq("id", d.id).eq("user_id", s.user.id);
      return error ? { ok: false, erro: ERRO } : { ok: true, pagina: null };
    }
    case "copiar": {
      const { data, error } = await tabela()
        .insert({ id: crypto.randomUUID(), user_id: s.user.id, texto: (PREFIXO_COPIA + d.texto).slice(0, LIMITE_PAGINA), contexto: existente!.contexto })
        .select(COLUNAS)
        .single<PaginaCaderno>();
      return error ? { ok: false, erro: ERRO } : { ok: true, pagina: existente, copia: data };
    }
  }
}

/** Arranca (apaga) uma página. A confirmação é feita na tela antes. */
export async function arrancarPagina(id: string): Promise<{ ok: boolean; erro?: string }> {
  const s = await exigirMembro();
  if (!z.string().uuid().safeParse(id).success) return { ok: false, erro: "Página inválida." };
  const { error } = await s.supabase.from("caderno_paginas").delete().eq("id", id).eq("user_id", s.user.id);
  return error ? { ok: false, erro: "Não consegui arrancar a página agora." } : { ok: true };
}
