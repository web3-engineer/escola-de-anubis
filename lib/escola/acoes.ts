"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { nomeSeguro, validarPublicacao } from "./regras";
import { exigirMembro } from "@/lib/sessao";

export type Estado = { erro?: string; sucesso?: boolean };
export async function publicar(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const sala = String(f.get("sala") ?? "");
  const texto = String(f.get("texto") ?? "").trim();
  const tipo = String(f.get("tipo") ?? "recado");
  const anexo = f.get("arquivo");
  const arquivo = anexo instanceof File && anexo.size > 0 ? anexo : null;
  const erro = validarPublicacao(tipo, texto, arquivo?.size ?? 0);
  if (erro) return { erro };
  if (!z.uuid().safeParse(sala).success || s.perfil.suspenso) return { erro: "Confira seu acesso à sala." };
  const { data: membro, error: falhaMembro } = await s.supabase.from("salas_aula_membros").select("sala_id").eq("sala_id", sala).eq("user_id", s.user.id).maybeSingle();
  if (falhaMembro || !membro) return { erro: "Você não participa desta turma." };
  let caminho: string | null = null;
  if (tipo === "arquivo" && arquivo) {
    caminho = `${sala}/${s.user.id}/${crypto.randomUUID()}`;
    const { error } = await s.supabase.storage.from("sala-aula").upload(caminho, arquivo, { contentType: "application/octet-stream", upsert: false });
    if (error) return { erro: "Não consegui enviar o arquivo. Tente novamente." };
  }
  const { error } = await s.supabase.from("salas_aula_posts").insert({ sala_id: sala, autor: s.user.id, texto, tipo, arquivo_caminho: caminho, arquivo_nome: caminho && arquivo ? nomeSeguro(arquivo.name) : null, arquivo_tamanho: caminho && arquivo ? arquivo.size : null });
  if (error) {
    if (caminho) await s.supabase.storage.from("sala-aula").remove([caminho]);
    return { erro: "Não foi possível publicar. Confira seu acesso à sala e tente novamente." };
  }
  revalidatePath("/escola");
  return { sucesso: true };
}
export async function responder(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const post = String(f.get("post") ?? "");
  const texto = String(f.get("texto") ?? "").trim();
  if (!texto || texto.length > 2000) return { erro: "Escreva uma resposta de até 2.000 caracteres." };
  const { error } = await s.supabase.from("salas_aula_respostas").insert({ post_id: post, autor: s.user.id, texto });
  if (error) return { erro: "Não foi possível enviar a resposta. Confira seu acesso à sala e tente novamente." };
  revalidatePath("/escola");
  return { sucesso: true };
}
export async function matricular(_: Estado, f: FormData): Promise<Estado> {
  const s = await exigirMembro();
  const sala = String(f.get("sala") ?? "");
  const nome = String(f.get("codinome") ?? "").trim();
  if (!nome || nome.length > 100) return { erro: "Informe o codinome do aluno." };
  const { data, error } = await s.supabase.rpc("matricular_na_sala_aula", { sala, nome });
  if (error || !data) return { erro: "Não encontrei esse membro ou você não tem acesso à turma." };
  revalidatePath("/escola");
  return { sucesso: true };
}
