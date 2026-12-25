import "server-only";
import { randomUUID } from "node:crypto";
import { readdir, rename, rm } from "node:fs/promises";
import path from "node:path";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { apagarMidia, bruto, enfileirar, lerFila, listarDisco, pastaMidia, tamanhoDe, tirarDaFila } from "./disco";
import { argsAudio, argsCapa, argsCopia, argsVideo, lerOnda, medir, rodar } from "./ffmpeg";
import { REGRAS, type TipoMidia } from "./regras";

type Linha = { id: string; dono: string; tipo: TipoMidia; origem: "envio" | "live"; estado: string };
type Pronta = { duracao: number; largura: number | null; altura: number | null; onda: number[] | null };

/** Um motivo que a pessoa entende; qualquer outra falha vira uma frase geral. */
class Recusa extends Error {}

async function converter(m: Linha): Promise<Pronta> {
  const de = bruto(m.dono, m.id), pasta = pastaMidia(m.dono, m.id);
  const med = await medir(de).catch(() => { throw new Recusa("Este arquivo não abriu. Tente outro."); });
  const { segundos, duracao: limite } = REGRAS[m.tipo];
  const longo = new Recusa(`Passa de ${limite}. Corte um pedaço e tente de novo.`);
  if (m.origem === "envio" && med.duracao !== null && med.duracao > segundos + 1) throw longo;
  // Escreve ao lado e só troca de nome no fim: ninguém recebe um arquivo pela metade. Nome único: dois preparos ao mesmo tempo não se misturam.
  const saida = path.join(pasta, `novo-${randomUUID()}.tmp`);
  if (m.tipo === "video") {
    if (!med.video) throw new Recusa("Não achei imagem neste vídeo.");
    await rodar("ffmpeg", m.origem === "live" ? argsCopia(de, saida) : argsVideo(de, saida, { segundos: segundos + 1, hdr: med.video.hdr, quadros: med.video.quadros }));
  } else {
    if (!med.audio) throw new Recusa("Não achei som neste arquivo.");
    await rodar("ffmpeg", argsAudio(de, saida, segundos + 1));
  }
  const fim = await medir(saida);
  const duracao = fim.duracao ?? 0;
  if (m.origem === "envio" && duracao > segundos + 0.9) throw longo;
  if (m.tipo === "video") {
    await rodar("ffmpeg", argsCapa(saida, path.join(pasta, "capa.jpg"), Math.min(1, duracao / 2)), 60_000);
    await rename(saida, path.join(pasta, "video.mp4"));
    return { duracao, largura: fim.video?.largura ?? null, altura: fim.video?.altura ?? null, onda: null };
  }
  const onda = await lerOnda(saida);
  await rename(saida, path.join(pasta, "audio.m4a"));
  return { duracao, largura: null, altura: null, onda };
}

async function prepararUma(id: string) {
  const sb = criarClienteAdmin();
  const { data: m, error } = await sb.from("midias").select("id, dono, tipo, origem, estado").eq("id", id).maybeSingle<Linha>();
  if (error) throw error; // Sem banco agora: o recado continua na fila.
  if (m?.estado === "preparando") {
    try {
      const { data: minha, error: e } = await sb.from("midias").update({ ...(await converter(m)), estado: "pronta", erro: null }).eq("id", id).eq("estado", "preparando").select("id");
      if (e) throw e;
      // Outro preparo chegou antes: só quem mudou o estado publica.
      if (m.origem === "live" && minha.length) await publicarGravacao(m);
      await rm(bruto(m.dono, id), { force: true });
      // Sobras de um preparo que caiu no meio.
      const pasta = pastaMidia(m.dono, id);
      for (const n of await readdir(pasta)) if (n.endsWith(".tmp")) await rm(path.join(pasta, n), { force: true });
    } catch (e) {
      console.error("Mídia que não deu para preparar:", id, e instanceof Error ? e.message : "falha");
      const { data: minha } = await sb.from("midias").update({ estado: "falhou", erro: e instanceof Recusa ? e.message : "Não consegui preparar este arquivo. Tente outro." }).eq("id", id).eq("estado", "preparando").select("id");
      // A gravação de uma live é única: o original fica no disco até a faxina, para dar tempo de salvar.
      if (m.origem === "envio" && minha?.length) await apagarMidia(m.dono, id);
    }
  }
  await tirarDaFila(id);
}

/** A live vira uma publicação no feed, se quem transmitiu publica lá e não desistiu da gravação. */
async function publicarGravacao(m: Linha) {
  const sb = criarClienteAdmin();
  const { data: l, error } = await sb.from("lives").select("titulo, gravar").eq("midia_id", m.id).maybeSingle<{ titulo: string; gravar: boolean }>();
  if (error) throw error;
  const { data: publica, error: e0 } = await sb.rpc("publica_no_feed", { p_id: m.dono });
  if (e0) throw e0;
  if (!l?.gravar || !publica) { await sb.from("midias").delete().eq("id", m.id); return; }
  const { data: post, error: e1 } = await sb.from("posts").insert({ autor: m.dono, espaco: "forum", tipo: "momento", texto: l.titulo }).select("id").single<{ id: string }>();
  if (e1) throw e1;
  const { error: e2 } = await sb.from("post_images").insert({ post_id: post.id, autor: m.dono, path: `${m.dono}/midia-${m.id}`, ordem: 0, midia_id: m.id });
  if (e2) { await sb.from("posts").delete().eq("id", post.id); throw e2; }
}

let rodando: Promise<void> | null = null;
/** Prepara o que está esperando, uma mídia por vez. */
export function prepararFila(): Promise<void> {
  rodando ??= (async () => {
    for (let fila = await lerFila(); fila.length; fila = await lerFila()) await prepararUma(fila[0]!);
  })().finally(() => { rodando = null; });
  return rodando;
}

const DIA = 24 * 3600_000;
/** Some com o que ninguém publicou em um dia e com o que o banco já esqueceu (publicação ou conta apagada). */
export async function faxina(agora = new Date()): Promise<number> {
  const sb = criarClienteAdmin();
  const { data: soltas, error } = await sb.from("midias").select("id, dono, post_images(id), lives(id), stories(id)").lt("criada_em", new Date(agora.getTime() - DIA).toISOString()).neq("estado", "preparando").limit(1000);
  if (error) throw error;
  const nada = (v: unknown) => (Array.isArray(v) ? v.length === 0 : !v);
  const sobram = ((soltas ?? []) as unknown as { id: string; post_images: unknown; lives: unknown; stories: unknown }[]).filter((m) => nada(m.post_images) && nada(m.lives) && nada(m.stories)).map((m) => m.id);
  if (sobram.length) await sb.from("midias").delete().in("id", sobram);
  // O servidor caiu entre receber o arquivo e pôr na fila: volta para a fila.
  const { data: paradas } = await sb.from("midias").select("id, dono").eq("estado", "preparando").lt("criada_em", new Date(agora.getTime() - 3600_000).toISOString()).limit(200);
  for (const m of (paradas ?? []) as { id: string; dono: string }[]) if ((await tamanhoDe(bruto(m.dono, m.id))) !== null) await enfileirar(m.id);
  let apagadas = 0;
  const velhas = (await listarDisco()).filter((d) => agora.getTime() - d.em > 3600_000);
  for (let i = 0; i < velhas.length; i += 100) {
    const leva = velhas.slice(i, i + 100);
    const { data, error: e } = await sb.from("midias").select("id").in("id", leva.map((d) => d.id));
    if (e) throw e;
    const vivas = new Set((data ?? []).map((x: { id: string }) => x.id));
    for (const d of leva) if (!vivas.has(d.id)) { await apagarMidia(d.dono, d.id); apagadas += 1; }
  }
  return apagadas;
}
