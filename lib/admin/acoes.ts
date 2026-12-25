"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { exigirAdmin } from "@/lib/sessao";
import { senhaProvisoria } from "@/lib/rito/credencial";
import { avisarSala, encerrarLive, encerrarLivesDe, liveLigada } from "@/lib/live/servidor";
import { apagarMidia } from "@/lib/midia/disco";
import { criarClienteAdmin } from "@/lib/supabase/admin";

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
// 12 caracteres de 32 símbolos (~1e18 combinações): inviável de adivinhar pela API pública convite_valido.
const codigoNovo = () => `ANUBIS-${[...randomBytes(12)].map((b) => ALFABETO[b % ALFABETO.length]).join("")}`;

export async function gerarConvite(form: FormData) {
  const s = await exigirAdmin();
  const dias = Math.min(90, Math.max(1, Number(form.get("dias") ?? 14) || 14));
  const nota = String(form.get("nota") ?? "").trim().slice(0, 120) || null;
  await s.supabase.from("invites").insert({ codigo: codigoNovo(), criado_por: s.user.id, nota, expira_em: new Date(Date.now() + dias * 864e5).toISOString() });
  revalidatePath("/admin/convites");
}

export async function revogarConvite(codigo: string) {
  const s = await exigirAdmin();
  await s.supabase.from("invites").update({ revogado: true }).eq("codigo", codigo);
  revalidatePath("/admin/convites");
}

export async function decidirCandidatura(userId: string, aprovar: boolean) {
  const s = await exigirAdmin();
  await s.supabase.rpc("decidir_candidatura", { alvo: userId, aprovar });
  revalidatePath("/admin/candidaturas");
}

/** ocultar = some para os membros (fica para o admin); remover = apaga; suspender = conta não age mais; resolver = fecha sem ação. */
export async function moderar(reportId: string, acao: "ocultar" | "remover" | "suspender" | "resolver") {
  const s = await exigirAdmin();
  const { data: r } = await s.supabase.from("reports").select("alvo_tipo, alvo_id, alvo_autor").eq("id", reportId).single<{ alvo_tipo: string; alvo_id: string; alvo_autor: string | null }>();
  if (!r) return;
  const tabela = r.alvo_tipo === "post" ? "posts" : r.alvo_tipo === "comment" ? "comments" : null;
  if (acao === "ocultar" && tabela) await s.supabase.from(tabela).update({ oculto: true }).eq("id", r.alvo_id);
  if (acao === "remover" && tabela) {
    // Apaga também as fotos do Storage, senão o caminho poderia ser reusado num relato novo.
    if (tabela === "posts") {
      const { data: imgs } = await s.supabase.from("post_images").select("path, autor, midia_id").eq("post_id", r.alvo_id);
      const lista = (imgs ?? []) as { path: string; autor: string; midia_id: string | null }[];
      const paths = lista.filter((i) => !i.midia_id).map((i) => i.path);
      if (paths.length) await criarClienteAdmin().storage.from("fotos").remove(paths);
      await Promise.all(lista.map((i) => i.midia_id && apagarMidia(i.autor, i.midia_id)));
    }
    await s.supabase.from(tabela).delete().eq("id", r.alvo_id);
  }
  // A conversa é fechada até para o admin: só a mensagem denunciada pode ser tirada, e pelo servidor.
  if (acao === "remover" && r.alvo_tipo === "mensagem") await criarClienteAdmin().from("mensagens").delete().eq("id", r.alvo_id);
  if (acao === "remover" && r.alvo_tipo === "live_comentario") {
    const { data: c } = await criarClienteAdmin().from("live_comentarios").delete().eq("id", r.alvo_id).select("live_id").maybeSingle<{ live_id: string }>();
    // Se a live ainda está no ar, some da tela de todos na hora.
    if (c && liveLigada()) await avisarSala(c.live_id, { t: "apagado", id: r.alvo_id });
  }
  if (acao === "remover" && r.alvo_tipo === "story") {
    const admin = criarClienteAdmin();
    const { data: st } = await admin.from("stories").delete().eq("id", r.alvo_id).select("autor, foto, midia_id").maybeSingle<{ autor: string; foto: string | null; midia_id: string | null }>();
    if (st?.foto) await admin.storage.from("fotos").remove([st.foto]);
    if (st?.midia_id) await apagarMidia(st.autor, st.midia_id);
  }
  if (acao === "remover" && r.alvo_tipo === "live") await encerrarLive(r.alvo_id);
  if (acao === "suspender") {
    let alvo = ["mensagem", "live", "live_comentario", "story"].includes(r.alvo_tipo) ? (r.alvo_autor ?? "") : r.alvo_id;
    if (tabela) {
      const { data } = await s.supabase.from(tabela).select("autor").eq("id", r.alvo_id).maybeSingle<{ autor: string }>();
      alvo = data?.autor ?? "";
    }
    if (alvo && alvo !== s.user.id) await s.supabase.from("profiles").update({ suspenso: true }).eq("id", alvo);
    if (alvo && alvo !== s.user.id) await encerrarLivesDe(alvo);
  }
  await s.supabase.from("reports").update({ status: "resolvida" }).eq("id", reportId);
  revalidatePath("/admin/denuncias");
}

/** Quem perdeu a senha: o admin gera uma provisória (mostrada uma vez) e passa para a pessoa, que troca em /conta. */
export async function novaSenha(userId: string): Promise<{ senha?: string; erro?: string }> {
  await exigirAdmin();
  const admin = criarClienteAdmin();
  // Ninguém entra como Nefertite: quem fala por ela é um ADM, pelo painel.
  const { data: ela } = await admin.from("profiles").select("id").eq("nefertite", true).maybeSingle<{ id: string }>();
  if (ela?.id === userId) return { erro: "Nefertite não usa senha: publique por ela no painel." };
  const senha = senhaProvisoria();
  const { error } = await admin.auth.admin.updateUserById(userId, { password: senha });
  if (error) return { erro: "Não consegui gerar a senha agora. Tente de novo." };
  return { senha };
}

/** Torna uma pessoa ADM (ou deixa de ser). O banco confere quem pede, e ninguém tira a si mesmo. */
export async function mudarAdmin(userId: string, ligar: boolean): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  const { error } = await criarClienteAdmin().rpc("definir_admin", { p_id: userId, p_ligar: ligar === true, p_quem: s.user.id });
  if (error) return { erro: error.code === "P0001" ? "Você não pode tirar o seu próprio ADM. Peça a outro ADM." : error.code === "P0002" ? (ligar ? "Esta conta ainda não terminou o rito, está suspensa ou já é ADM." : "Esta conta não pode deixar de ser ADM por aqui.") : "Não consegui agora. Tente de novo." };
  // Se a pessoa estava com o app aberto, o menu dela muda na próxima tela.
  revalidatePath("/", "layout");
  return {};
}

/** Tira um ADM do feed da Escola (ele publica só no próprio perfil) ou o põe de volta. */
export async function mudarFeedDoAdmin(userId: string, fora: boolean): Promise<{ erro?: string }> {
  const s = await exigirAdmin();
  const { error } = await criarClienteAdmin().rpc("definir_fora_do_feed", { p_id: userId, p_fora: fora === true, p_quem: s.user.id });
  if (error) return { erro: error.code === "P0001" ? "Peça a outro ADM para mudar isto na sua conta." : error.code === "P0002" ? "Só vale para quem é ADM." : "Não consegui agora. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}
