"use server";

import { after } from "next/server";
import { z } from "zod";
import { enviarAvisosPendentes } from "@/lib/avisos/pendentes";
import { meuAutor } from "@/lib/forum/consultas";
import { cabe } from "@/lib/midia/disco";
import { podePublicar } from "@/lib/forum/casa";
import { exigirMembro } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { lerConversaLive } from "./consultas";
import { criarFreio } from "./limite";
import { abrirSala, avisarSala, criarEntrada, encerrarLive, gravacaoPegou, gravarSala, liveLigada, livekit, permissoes } from "./servidor";
import { MAX_COMENTARIO, MAX_CONVIDADOS, MAX_TITULO, type ComentarioLive, type ConversaLive, type Entrada, type Palco, type ResumoLive } from "./tipos";

type R<T = object> = ({ erro?: undefined } & T) | { erro: string };
type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
type Live = { id: string; dono: string; titulo: string; estado: string; comentarios_abertos: boolean };
const Id = z.uuid();
/** Uma live de 3 horas ocupa cerca de 2 GB. */
const RESERVA = process.env.NODE_ENV === "production" ? 2.5 * 1024 ** 3 : 100 * 1024 ** 2;
const NAO_DEU = "Não deu certo agora. Tente de novo.";
const ACABOU = "Esta live já terminou.";
const log = (oque: string) => (e: unknown) => console.error(`${oque}:`, e instanceof Error ? e.message : "falha");

/** A live no ar, lida com os olhos da pessoa: bloqueio, suspensão e sala fechada já ficam de fora. */
async function noAr(s: Sessao, id: string): Promise<Live | null> {
  if (!Id.safeParse(id).success || !liveLigada()) return null;
  const { data } = await s.supabase.from("lives").select("id, dono, titulo, estado, comentarios_abertos").eq("id", id).eq("estado", "ao_vivo").maybeSingle<Live>();
  return data;
}
async function minhaNoAr(id: string) {
  const s = await exigirMembro();
  const l = await noAr(s, id);
  return l && l.dono === s.user.id ? { s, l } : null;
}
const presenca = async (live: string, user: string) => (await criarClienteAdmin().from("live_presencas").select("palco, retirada").eq("live_id", live).eq("user_id", user).maybeSingle<{ palco: Palco; retirada: boolean }>()).data;

/** Muda o lugar da pessoa no banco e na sala, onde todos veem na hora. */
async function porNoPalco(live: string, user: string, palco: Palco) {
  const { data, error } = await criarClienteAdmin().from("live_presencas").update({ palco }).eq("live_id", live).eq("user_id", user).select("user_id");
  if (error || !data?.length) return false;
  await livekit().salas.updateParticipant(live, user, { attributes: { palco }, permission: permissoes(palco === "no_palco") });
  return true;
}

/** Prepara a sala de quem vai transmitir. Ninguém é avisado até `comecar`. Se já houver uma no ar, volta para ela. */
export async function abrirLive(titulo: string, gravar: boolean): Promise<R<{ id: string; entrada: Entrada; jaNoAr: boolean }>> {
  const s = await exigirMembro();
  if (!liveLigada()) return { erro: NAO_DEU };
  if (s.perfil.suspenso) return { erro: "Sua conta não pode transmitir agora." };
  // A gravação vira publicação no feed: só para quem publica lá.
  const grava = gravar === true && podePublicar(s.perfil);
  const t = String(titulo).trim().slice(0, MAX_TITULO);
  const admin = criarClienteAdmin();
  try {
    const { data: aberta } = await admin.from("lives").select("id, estado").eq("dono", s.user.id).neq("estado", "encerrada").maybeSingle<{ id: string; estado: string }>();
    let id = aberta?.id;
    if (aberta?.estado === "preparando") await admin.from("lives").update({ titulo: t, gravar: grava, criada_em: new Date().toISOString() }).eq("id", aberta.id);
    if (!id) {
      const { data, error } = await admin.from("lives").insert({ dono: s.user.id, titulo: t, gravar: grava }).select("id").single<{ id: string }>();
      if (error) throw error;
      id = data.id;
    }
    await abrirSala(id);
    return { id, entrada: await criarEntrada(id, await meuAutor(s), { dono: true, palco: "no_palco" }), jaNoAr: aberta?.estado === "ao_vivo" };
  } catch (e) {
    log("Abrir live")(e);
    return { erro: "Não consegui abrir a sala agora. Tente de novo em um minuto." };
  }
}

/** A câmera já está na sala: vai ao ar, começa a gravar e chama quem segue. */
export async function comecar(id: string, retrato: boolean): Promise<R<{ comecou_em: string; gravando: boolean }>> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return { erro: NAO_DEU };
  const admin = criarClienteAdmin();
  const { data: l } = await admin.from("lives").update({ estado: "ao_vivo", comecou_em: new Date().toISOString() }).eq("id", id).eq("dono", s.user.id).eq("estado", "preparando").select("gravar, comecou_em, sala_aula_id").maybeSingle<{ gravar: boolean; comecou_em: string; sala_aula_id: string | null }>();
  if (!l) return { erro: NAO_DEU };
  after(async () => {
    if (l.gravar) {
      try {
        if (!(await cabe(RESERVA))) throw new Error("disco quase cheio");
        let pegou = false;
        for (let vez = 0; vez < 2 && !pegou; vez++) {
          const egress_id = await gravarSala(id, retrato === true);
          await admin.from("lives").update({ egress_id }).eq("id", id);
          pegou = await gravacaoPegou(egress_id);
          if (!pegou && !(await livekit().salas.listRooms([id])).length) return;
        }
        if (!pegou) throw new Error("o gravador não começou");
      } catch (e) {
        log("Gravação da live")(e);
        await admin.from("lives").update({ gravar: false }).eq("id", id);
        await avisarSala(id, { t: "sem_gravacao" });
      }
    }
  });
  after(async () => {
    const ids = l.sala_aula_id
      ? ((await admin.from("salas_aula_membros").select("user_id").eq("sala_id", l.sala_aula_id).limit(5000)).data ?? []).map((m: { user_id: string }) => m.user_id)
      : ((await admin.from("follows").select("seguidor").eq("seguido", s.user.id).limit(5000)).data ?? []).map((f: { seguidor: string }) => f.seguidor);
    for (let i = 0; i < ids.length; i += 200) await enviarAvisosPendentes(new Date(), ids.slice(i, i + 200)).catch(log("Aviso de live"));
  });
  return { comecou_em: l.comecou_em, gravando: l.gravar };
}

/** Entrar para assistir (ou voltar ao palco, se a conexão caiu). */
export async function entrarNaLive(id: string): Promise<R<{ entrada: Entrada; palco: Palco }>> {
  const s = await exigirMembro();
  const l = await noAr(s, id);
  if (!l) return { erro: ACABOU };
  const p = await presenca(id, s.user.id);
  if (p?.retirada) return { erro: "Quem transmite tirou você desta live." };
  try {
    const sala = (await livekit().salas.listRooms([id]))[0];
    if (!sala) return { erro: ACABOU };
    if (sala.numParticipants >= 300) return { erro: "A live está lotada agora. Tente de novo em alguns minutos." };
    const dono = l.dono === s.user.id;
    if (!dono) await criarClienteAdmin().rpc("live_entrou", { p_live: id, p_user: s.user.id, p_agora: sala.numParticipants });
    const palco = dono ? "no_palco" : (p?.palco ?? "plateia");
    return { entrada: await criarEntrada(id, await meuAutor(s), { dono, palco }), palco };
  } catch (e) {
    log("Entrar na live")(e);
    return { erro: NAO_DEU };
  }
}

export async function lerConversa(id: string): Promise<ConversaLive | null> {
  const s = await exigirMembro();
  return Id.safeParse(id).success ? lerConversaLive(s, id) : null;
}

const falaRapida = criarFreio(3, 4000), falaMuito = criarFreio(25, 60_000), bate = criarFreio(4, 4000);

export async function comentarNaLive(id: string, texto: string): Promise<R<{ comentario: ComentarioLive }>> {
  const s = await exigirMembro();
  const t = String(texto).trim();
  if (!t || t.length > MAX_COMENTARIO) return { erro: `O comentário pode ter até ${MAX_COMENTARIO} letras.` };
  const l = await noAr(s, id);
  if (!l) return { erro: ACABOU };
  if (s.perfil.suspenso) return { erro: "Sua conta não pode comentar agora." };
  if (l.dono !== s.user.id) {
    if (!l.comentarios_abertos) return { erro: "Os comentários estão fechados." };
    const p = await presenca(id, s.user.id);
    if (!p || p.retirada) return { erro: NAO_DEU };
  }
  if (!falaRapida(s.user.id) || !falaMuito(s.user.id)) return { erro: "Calma, um comentário de cada vez." };
  const { data, error } = await criarClienteAdmin().from("live_comentarios").insert({ live_id: id, autor: s.user.id, texto: t }).select("id, texto, criado_em").single<{ id: string; texto: string; criado_em: string }>();
  if (error || !data) return { erro: NAO_DEU };
  const comentario = { ...data, autor: await meuAutor(s) };
  await avisarSala(id, { t: "comentario", c: comentario });
  return { comentario };
}

/** Quem escreveu apaga o seu; quem transmite apaga qualquer um. */
export async function apagarDaLive(id: string, comentario: string): Promise<R> {
  const s = await exigirMembro();
  const l = await noAr(s, id);
  if (!l || !Id.safeParse(comentario).success) return { erro: ACABOU };
  let q = criarClienteAdmin().from("live_comentarios").delete().eq("id", comentario).eq("live_id", id);
  if (l.dono !== s.user.id) q = q.eq("autor", s.user.id);
  const { data, error } = await q.select("id");
  if (error || !data?.length) return { erro: NAO_DEU };
  await avisarSala(id, { t: "apagado", id: comentario });
  return {};
}

export async function fixarNaLive(id: string, comentario: string | null): Promise<R> {
  const m = await minhaNoAr(id);
  if (!m || (comentario !== null && !Id.safeParse(comentario).success)) return { erro: ACABOU };
  if (comentario) {
    const { data } = await m.s.supabase.from("live_comentarios").select("id").eq("id", comentario).eq("live_id", id).maybeSingle();
    if (!data) return { erro: NAO_DEU };
  }
  const { error } = await criarClienteAdmin().from("lives").update({ fixado: comentario }).eq("id", id);
  if (error) return { erro: NAO_DEU };
  await avisarSala(id, { t: "fixado", c: (await lerConversaLive(m.s, id)).fixado });
  return {};
}

export async function abrirComentarios(id: string, aberta: boolean): Promise<R> {
  if (!(await minhaNoAr(id))) return { erro: ACABOU };
  const { error } = await criarClienteAdmin().from("lives").update({ comentarios_abertos: aberta === true }).eq("id", id);
  if (error) return { erro: NAO_DEU };
  await avisarSala(id, { t: "conversa", aberta: aberta === true });
  return {};
}

/** Os toques chegam somados, a cada segundo e meio, para não pesar. */
export async function mandarCoracoes(id: string, n: number): Promise<void> {
  const s = await exigirMembro();
  const quantos = Math.min(30, Math.max(0, Math.floor(Number(n) || 0)));
  if (!quantos || !bate(s.user.id) || !(await noAr(s, id))) return;
  await Promise.all([criarClienteAdmin().rpc("live_somar_coracoes", { p_live: id, p_n: quantos }), avisarSala(id, { t: "coracoes", n: quantos, de: s.user.id })]);
}

/** Na plateia: levantar a mão, baixar, ou responder ao convite. */
export async function mudarMeuLugar(id: string, para: "pedir" | "desistir" | "entrar" | "sair"): Promise<R> {
  const s = await exigirMembro();
  const l = await noAr(s, id);
  if (!l || l.dono === s.user.id) return { erro: ACABOU };
  const p = await presenca(id, s.user.id);
  if (!p || p.retirada) return { erro: NAO_DEU };
  if (para === "pedir" && p.palco !== "plateia") return {};
  if (para === "entrar" && p.palco !== "convidado") return { erro: "O convite não vale mais." };
  if (para === "entrar" && (await convidadosNoPalco(id)) >= MAX_CONVIDADOS) return { erro: "O palco está cheio agora." };
  const ok = await porNoPalco(id, s.user.id, para === "pedir" ? "pediu" : para === "entrar" ? "no_palco" : "plateia").catch((e) => { log("Palco")(e); return false; });
  return ok ? {} : { erro: NAO_DEU };
}
const convidadosNoPalco = async (id: string) => (await criarClienteAdmin().from("live_presencas").select("user_id", { count: "exact", head: true }).eq("live_id", id).eq("palco", "no_palco")).count ?? 0;

/** Quem transmite: chamar para o palco, recusar um pedido, tirar do palco, silenciar ou retirar da live. */
export async function cuidarDe(id: string, quem: string, oque: "chamar" | "descer" | "silenciar" | "retirar"): Promise<R> {
  const m = await minhaNoAr(id);
  if (!m || !Id.safeParse(quem).success || quem === m.s.user.id) return { erro: ACABOU };
  const { salas } = livekit();
  try {
    if (oque === "silenciar") {
      const p = await salas.getParticipant(id, quem);
      await Promise.all(p.tracks.filter((t) => t.source === 2 && !t.muted).map((t) => salas.mutePublishedTrack(id, quem, t.sid, true)));
      return {};
    }
    if (oque === "retirar") {
      const { error } = await criarClienteAdmin().from("live_presencas").update({ retirada: true, palco: "plateia" }).eq("live_id", id).eq("user_id", quem);
      if (error) return { erro: NAO_DEU };
      // Também invalida a chave que a pessoa já tem: ela não volta com a antiga.
      await salas.removeParticipant(id, quem, { revokeTokenTs: BigInt(Math.floor(Date.now() / 1000)) });
      return {};
    }
    if (oque === "chamar" && (await convidadosNoPalco(id)) >= MAX_CONVIDADOS) return { erro: `Cabem até ${MAX_CONVIDADOS} convidados. Tire alguém do palco antes.` };
    return (await porNoPalco(id, quem, oque === "chamar" ? "convidado" : "plateia")) ? {} : { erro: NAO_DEU };
  } catch (e) {
    log("Cuidar da live")(e);
    return { erro: "Essa pessoa já saiu." };
  }
}

export async function encerrar(id: string): Promise<R<{ resumo: ResumoLive }>> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return { erro: NAO_DEU };
  const { data: l } = await s.supabase.from("lives").select("estado").eq("id", id).eq("dono", s.user.id).maybeSingle<{ estado: string }>();
  if (!l) return { erro: NAO_DEU };
  try {
    if (l.estado !== "encerrada") await encerrarLive(id, s.user.id);
  } catch (e) {
    log("Encerrar live")(e);
    return { erro: "Não consegui encerrar. Toque de novo." };
  }
  const resumo = await resumoDaLive(id);
  return resumo ? { resumo } : { erro: NAO_DEU };
}

/** Os números da live, só para quem transmitiu. */
export async function resumoDaLive(id: string): Promise<ResumoLive | null> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return null;
  const admin = criarClienteAdmin();
  const [{ data: l }, { count: pessoas }, { count: comentarios }, { data: n }] = await Promise.all([
    admin.from("lives").select("comecou_em, terminou_em, gravar, egress_id, midia_id").eq("id", id).eq("dono", s.user.id).maybeSingle<{ comecou_em: string | null; terminou_em: string | null; gravar: boolean; egress_id: string | null; midia_id: string | null }>(),
    admin.from("live_presencas").select("user_id", { count: "exact", head: true }).eq("live_id", id),
    admin.from("live_comentarios").select("id", { count: "exact", head: true }).eq("live_id", id),
    admin.from("live_numeros").select("pico, coracoes").eq("live_id", id).maybeSingle<{ pico: number; coracoes: number }>(),
  ]);
  if (!l) return null;
  const segundos = l.comecou_em ? (new Date(l.terminou_em ?? Date.now()).getTime() - new Date(l.comecou_em).getTime()) / 1000 : 0;
  return { segundos, pico: n?.pico ?? 0, pessoas: pessoas ?? 0, comentarios: comentarios ?? 0, coracoes: n?.coracoes ?? 0, gravando: l.gravar && !!(l.egress_id || l.midia_id) };
}

/** Desistiu de deixar a gravação: não vai ao mural, e sai dele se já foi. */
export async function descartarGravacao(id: string): Promise<R> {
  const s = await exigirMembro();
  if (!Id.safeParse(id).success) return { erro: NAO_DEU };
  const admin = criarClienteAdmin();
  const { data: l, error } = await admin.from("lives").update({ gravar: false }).eq("id", id).eq("dono", s.user.id).eq("estado", "encerrada").select("midia_id").maybeSingle<{ midia_id: string | null }>();
  if (error || !l) return { erro: NAO_DEU };
  if (l.midia_id) {
    const { data: no } = await admin.from("post_images").select("post_id").eq("midia_id", l.midia_id).maybeSingle<{ post_id: string }>();
    if (no) await admin.from("posts").delete().eq("id", no.post_id).eq("autor", s.user.id);
    else await admin.from("midias").delete().eq("id", l.midia_id).eq("dono", s.user.id);
  }
  return {};
}
