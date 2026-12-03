import { NextResponse } from "next/server";
import { montarExportacao } from "@/lib/perfil/exportar";
import { obterSessao } from "@/lib/sessao";

/** GET → arquivo JSON com tudo o que é da pessoa (LGPD). */
export async function GET() {
  const s = await obterSessao();
  if (!s) return NextResponse.json({ erro: "Entre na Escola." }, { status: 401 });
  const uid = s.user.id;
  const sb = s.supabase;
  const [perfil, nascimento, mapa, conversas, mensagens, posts, comentarios, candidatura, ritual, preferencias, inscricoes, avisos, caderno, provas, travessias, pesagens] = await Promise.all([
    sb.from("profiles").select("*").eq("id", uid).maybeSingle(),
    sb.from("birth_data").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("charts").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("oracle_threads").select("*").eq("user_id", uid),
    sb.from("oracle_messages").select("id, thread_id, user_id, papel, texto, links_validos, criado_em").eq("user_id", uid),
    sb.from("posts").select("*, post_images(path, ordem)").eq("autor", uid),
    sb.from("comments").select("*").eq("autor", uid),
    sb.from("alquimia_applications").select("*").eq("user_id", uid).maybeSingle(),
    sb.from("ritual_tiragens").select("*").eq("user_id", uid),
    sb.from("notificacao_preferencias").select("*").eq("user_id", uid).maybeSingle(),
    // As chaves do push (p256dh, auth) nem saem do banco: a exportação só mostra o serviço.
    sb.from("push_inscricoes").select("id, user_id, endpoint, criado_em").eq("user_id", uid),
    sb.from("notificacoes").select("*").eq("user_id", uid),
    sb.from("caderno_paginas").select("*").eq("user_id", uid).order("criado_em"),
    sb.from("caminho_provas").select("*").eq("user_id", uid).order("feito_em"),
    sb.from("caminho_travessias").select("*").eq("user_id", uid).order("capitulo"),
    sb.from("pesagens").select("*").eq("user_id", uid).order("dia"),
  ]);
  const corpo = montarExportacao(
    {
      perfil: perfil.data,
      nascimento: nascimento.data,
      mapa: mapa.data,
      conversas: conversas.data ?? [],
      mensagens: mensagens.data ?? [],
      posts: posts.data ?? [],
      comentarios: comentarios.data ?? [],
      candidatura: candidatura.data,
      ritual: ritual.data ?? [],
      preferencias: preferencias.data,
      inscricoes: inscricoes.data ?? [],
      avisos: avisos.data ?? [],
      caderno: caderno.data ?? [],
      provas: provas.data ?? [],
      travessias: travessias.data ?? [],
      pesagens: pesagens.data ?? [],
    },
    uid,
  );
  return new NextResponse(JSON.stringify(corpo, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="escola-de-anubis-meus-dados-${new Date().toISOString().slice(0, 10)}.json"`,
      "cache-control": "no-store",
    },
  });
}
