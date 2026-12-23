import "server-only";
import { AccessToken, AudioCodec, EgressClient, EgressStatus, EncodedFileOutput, EncodedFileType, EncodingOptions, RoomServiceClient, TrackSource, VideoCodec, type ParticipantPermission } from "livekit-server-sdk";
import type { Autor } from "@/lib/forum/tipos";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { Entrada, Palco, Recado } from "./tipos";

/** LIVEKIT_URL: por onde o servidor fala com o LiveKit. LIVEKIT_WSS: por onde os aparelhos entram. */
const conf = () => ({ url: process.env.LIVEKIT_URL, wss: process.env.LIVEKIT_WSS, chave: process.env.LIVEKIT_API_KEY, segredo: process.env.LIVEKIT_API_SECRET });
/** Sem o LiveKit configurado, nada de live aparece no app. */
export const liveLigada = () => Object.values(conf()).every(Boolean);

let guardados: { salas: RoomServiceClient; gravador: EgressClient } | null = null;
export function livekit() {
  const c = conf();
  if (!liveLigada()) throw new Error("LiveKit não configurado");
  guardados ??= { salas: new RoomServiceClient(c.url!, c.chave, c.segredo, { requestTimeout: 8 }), gravador: new EgressClient(c.url!, c.chave, c.segredo, { requestTimeout: 15 }) };
  return guardados;
}

const FONTES = [TrackSource.CAMERA, TrackSource.MICROPHONE, TrackSource.SCREEN_SHARE, TrackSource.SCREEN_SHARE_AUDIO];
export const permissoes = (publica: boolean): Partial<ParticipantPermission> => ({ canSubscribe: true, canPublish: publica, canPublishData: false, canUpdateMetadata: false, hidden: false, ...(publica ? { canPublishSources: FONTES } : {}) });

/** A chave de entrada vale 2 minutos: quem foi retirado precisa pedir outra, e não recebe. */
export async function criarEntrada(sala: string, quem: Autor, o: { dono: boolean; palco: Palco }): Promise<Entrada> {
  const c = conf();
  const t = new AccessToken(c.chave, c.segredo, { identity: quem.id, name: quem.nome_exibicao, ttl: 120, metadata: JSON.stringify({ avatar: quem.avatar_url }), attributes: { papel: o.dono ? "dono" : "membro", palco: o.palco } });
  const publica = o.dono || o.palco === "no_palco";
  t.addGrant({ room: sala, roomJoin: true, canSubscribe: true, canPublish: publica, canPublishData: false, canUpdateOwnMetadata: false, ...(publica ? { canPublishSources: FONTES } : {}) });
  return { url: c.wss!, token: await t.toJwt() };
}

export async function avisarSala(sala: string, r: Recado) {
  // Confiável e em ordem; se a sala já não existe, não há a quem avisar.
  await livekit().salas.sendData(sala, new TextEncoder().encode(JSON.stringify(r)), 0, { topic: "escola" }).catch(() => {});
}

export async function abrirSala(sala: string) {
  await livekit().salas.createRoom({ name: sala, emptyTimeout: 300, departureTimeout: 120, maxParticipants: 300 });
}

/** 720p leve: cerca de 0,7 GB por hora. */
export async function gravarSala(sala: string, retrato: boolean): Promise<string> {
  const arquivo = new EncodedFileOutput({ fileType: EncodedFileType.MP4, filepath: `/gravacoes/${sala}.mp4`, disableManifest: true });
  const encodingOptions = new EncodingOptions({ width: retrato ? 720 : 1280, height: retrato ? 1280 : 720, framerate: 30, videoCodec: VideoCodec.H264_MAIN, videoBitrate: 1500, keyFrameInterval: 4, audioCodec: AudioCodec.AAC, audioBitrate: 96, audioFrequency: 48000 });
  return (await livekit().gravador.startRoomCompositeEgress(sala, arquivo, { layout: "grid", encodingOptions })).egressId;
}

const espera = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Acompanha o começo da gravação, que é quando ela pode falhar: `false` = não gravou. */
export async function gravacaoPegou(egressId: string): Promise<boolean> {
  for (let i = 0; i < 20; i++) {
    await espera(2000);
    const [e] = await livekit().gravador.listEgress({ egressId });
    if (e?.status === EgressStatus.EGRESS_ACTIVE) return true;
    // Já acabou: ou a live foi curtinha e gravou, ou falhou.
    if (e && e.status > EgressStatus.EGRESS_ENDING) return e.status === EgressStatus.EGRESS_COMPLETE;
  }
  return false;
}

const ehMembro = (identidade: string) => /^[0-9a-f-]{36}$/.test(identidade);
/** Quem está na sala agora (o gravador não conta). Aproveita para guardar o pico de quem assiste. */
export async function quemEsta(sala: string, dono: string): Promise<string[]> {
  const ids = (await livekit().salas.listParticipants(sala)).map((p) => p.identity).filter(ehMembro);
  const assistindo = ids.filter((i) => i !== dono).length;
  if (assistindo) await criarClienteAdmin().from("live_numeros").update({ pico: assistindo }).eq("live_id", sala).lt("pico", assistindo);
  return ids;
}

/** Fecha para todos. A gravação termina sozinha quando a sala some. */
export async function encerrarLive(id: string, dono?: string) {
  if (dono && liveLigada()) await quemEsta(id, dono).catch(() => {});
  const { error } = await criarClienteAdmin().from("lives").update({ estado: "encerrada", terminou_em: new Date().toISOString() }).eq("id", id).neq("estado", "encerrada");
  if (error) throw error;
  if (liveLigada()) await livekit().salas.deleteRoom(id).catch(() => {});
}

/** Conta suspensa ou apagada: a transmissão aberta cai junto. */
export async function encerrarLivesDe(dono: string) {
  const { data } = await criarClienteAdmin().from("lives").select("id").eq("dono", dono).neq("estado", "encerrada");
  for (const l of (data ?? []) as { id: string }[]) await encerrarLive(l.id);
}
