"use client";

import { DisconnectReason, LogLevel, Room, setLogLevel, RoomEvent, Track, VideoPresets, type LocalTrack, type Participant } from "livekit-client";
import { useCallback, useEffect, useRef, useState } from "react";
import { entrarNaLive, lerConversa, mandarCoracoes } from "@/lib/live/acoes";
import { lerRecado, type ComentarioLive, type ConversaLive, type Entrada, type Palco } from "@/lib/live/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";

export type Fase = "entrando" | "dentro" | "voltando" | "caiu" | "fim" | "retirada" | "outro_lugar" | "recusada";
export type Presente = { id: string; nome: string; avatar: string | null; dono: boolean; palco: Palco; mudo: boolean };

const avatarDe = (p: Participant) => { try { return (JSON.parse(p.metadata || "{}") as { avatar?: string | null }).avatar ?? null; } catch { return null; } };
export const verPresente = (p: Participant): Presente => ({ id: p.identity, nome: p.name || "Centelha", avatar: avatarDe(p), dono: p.attributes.papel === "dono", palco: (p.attributes.palco as Palco) || "plateia", mudo: !p.isMicrophoneEnabled });

/** O gravador entra na sala como participante sem rosto: não conta como gente. */
const ehGente = (p: Participant) => /^[0-9a-f-]{36}$/.test(p.identity);

export const CAMERA = { resolution: VideoPresets.h720.resolution } as const;
export const criarSala = () => new Room({ adaptiveStream: true, dynacast: true, videoCaptureDefaults: CAMERA, audioCaptureDefaults: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, publishDefaults: { videoSimulcastLayers: [VideoPresets.h180, VideoPresets.h360], stopMicTrackOnMute: false } });

// As quedas já aparecem na tela com as nossas palavras.
setLogLevel(LogLevel.silent);

const GUARDA = 200;

/** Uma sala do LiveKit com a conversa, os corações e a presença. A sala só fala com o servidor: ninguém manda recado direto aos outros. */
export function useSala({ id, inicial, pronta, bloqueados }: { id: string; inicial: ConversaLive; /** Quem transmite já chega com a sala conectada. */ pronta?: Room; bloqueados: string[] }) {
  const [sala] = useState(() => pronta ?? criarSala());
  const [fase, setFase] = useState<Fase>(pronta ? "dentro" : "entrando");
  const [recusa, setRecusa] = useState("");
  const [, redesenhar] = useState(0);
  const [comentarios, setComentarios] = useState<ComentarioLive[]>(inicial.comentarios);
  const [fixado, setFixado] = useState(inicial.fixado);
  const [aberta, setAberta] = useState(inicial.aberta);
  const [semGravacao, setSemGravacao] = useState(false);
  const [precisaToque, setPrecisaToque] = useState(false);
  const [pulsos, setPulsos] = useState<{ k: number; desvio: number }[]>([]);
  const contador = useRef(0);
  const acumulados = useRef(0);
  const adeus = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fora = useRef(new Set(bloqueados));

  const pulsar = useCallback((n: number) => {
    const novos = Array.from({ length: Math.min(n, 8) }, () => ({ k: ++contador.current, desvio: Math.random() }));
    novos.forEach((p, i) => setTimeout(() => {
      setPulsos((l) => [...l.slice(-24), p]);
      setTimeout(() => setPulsos((l) => l.filter((x) => x.k !== p.k)), 2600);
    }, i * 140));
  }, []);
  const somar = useCallback((c: ComentarioLive) => setComentarios((l) => (fora.current.has(c.autor.id) || l.some((x) => x.id === c.id) ? l : [...l.slice(-GUARDA), c])), []);
  const acertar = useCallback(async () => {
    const r = await chamarServidor(() => lerConversa(id));
    if (!r.ok || !r.valor) return;
    setComentarios(r.valor.comentarios);
    setFixado(r.valor.fixado);
    setAberta(r.valor.aberta);
  }, [id]);

  const entrar = useCallback(async () => {
    setFase("entrando");
    const r = await chamarServidor(() => entrarNaLive(id));
    if (!r.ok) return setFase("caiu");
    if (r.valor.erro !== undefined) { setRecusa(r.valor.erro); return setFase(r.valor.erro.includes("terminou") ? "fim" : "recusada"); }
    try {
      await sala.connect(r.valor.entrada.url, r.valor.entrada.token);
      setFase("dentro");
      setPrecisaToque(!sala.canPlaybackAudio);
    } catch {
      setFase("caiu");
    }
  }, [id, sala]);

  useEffect(() => {
    const mexeu = () => redesenhar((n) => n + 1);
    const eventos = [RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted, RoomEvent.LocalTrackPublished, RoomEvent.LocalTrackUnpublished, RoomEvent.ParticipantAttributesChanged, RoomEvent.ParticipantPermissionsChanged, RoomEvent.ParticipantMetadataChanged, RoomEvent.ActiveSpeakersChanged, RoomEvent.RecordingStatusChanged, RoomEvent.Connected] as const;
    for (const e of eventos) sala.on(e, mexeu);
    const chegou = (dados: Uint8Array, quem?: Participant) => {
      // Recado de verdade vem do servidor, que não é participante.
      if (quem) return;
      const r = lerRecado(dados);
      if (r?.t === "comentario") somar(r.c);
      else if (r?.t === "apagado") setComentarios((l) => l.filter((c) => c.id !== r.id));
      else if (r?.t === "fixado") setFixado(r.c && fora.current.has(r.c.autor.id) ? null : r.c);
      else if (r?.t === "conversa") setAberta(r.aberta);
      else if (r?.t === "coracoes" && r.de !== sala.localParticipant.identity) pulsar(r.n);
      else if (r?.t === "sem_gravacao") setSemGravacao(true);
    };
    const voltando = () => setFase("voltando");
    const voltou = () => { setFase("dentro"); void acertar(); };
    const saiu = (motivo?: DisconnectReason) => {
      if (motivo === DisconnectReason.CLIENT_INITIATED) return;
      setFase(motivo === DisconnectReason.ROOM_DELETED || motivo === DisconnectReason.ROOM_CLOSED ? "fim" : motivo === DisconnectReason.PARTICIPANT_REMOVED ? "retirada" : motivo === DisconnectReason.DUPLICATE_IDENTITY ? "outro_lugar" : "caiu");
    };
    const som = () => setPrecisaToque(!sala.canPlaybackAudio);
    sala.on(RoomEvent.DataReceived, chegou).on(RoomEvent.Reconnecting, voltando).on(RoomEvent.Reconnected, voltou).on(RoomEvent.Disconnected, saiu).on(RoomEvent.AudioPlaybackStatusChanged, som);
    return () => {
      for (const e of eventos) sala.off(e, mexeu);
      sala.off(RoomEvent.DataReceived, chegou).off(RoomEvent.Reconnecting, voltando).off(RoomEvent.Reconnected, voltou).off(RoomEvent.Disconnected, saiu).off(RoomEvent.AudioPlaybackStatusChanged, som);
    };
  }, [sala, somar, pulsar, acertar]);

  // Quem assiste entra sozinho; quem transmite já entrou no estúdio.
  useEffect(() => {
    let vivo = true;
    clearTimeout(adeus.current);
    if (!pronta) queueMicrotask(() => { if (vivo) void entrar(); });
    // Espera um instante: em desenvolvimento o React desmonta e monta de novo na mesma hora.
    return () => { vivo = false; adeus.current = setTimeout(() => void sala.disconnect(), 0); };
  }, [pronta, entrar, sala]);

  useEffect(() => {
    const t = setInterval(() => {
      const n = acumulados.current;
      if (!n) return;
      acumulados.current = 0;
      void chamarServidor(() => mandarCoracoes(id, n));
    }, 1500);
    return () => clearInterval(t);
  }, [id]);

  // A tela não apaga no meio da live.
  useEffect(() => {
    let trava: WakeLockSentinel | undefined, vivo = true;
    const pedir = () => { if (!document.hidden) void navigator.wakeLock?.request("screen").then((t) => { if (vivo) trava = t; else void t.release(); }).catch(() => {}); };
    pedir();
    document.addEventListener("visibilitychange", pedir);
    return () => { vivo = false; document.removeEventListener("visibilitychange", pedir); void trava?.release().catch(() => {}); };
  }, []);

  const eu = sala.localParticipant;
  const todos: Participant[] = [...(eu.identity ? [eu] : []), ...sala.remoteParticipants.values()].filter(ehGente);
  return {
    sala, fase, setFase, recusa, entrar, todos, eu,
    comentarios, somar, fixado, aberta, semGravacao, precisaToque, pulsos,
    ressoar: () => { acumulados.current = Math.min(30, acumulados.current + 1); pulsar(1); },
    ouvir: () => void sala.startAudio().catch(() => {}),
  };
}

/** Liga a sala com a câmera e o microfone que a pessoa já viu na prévia. */
export async function transmitir(entrada: Entrada, faixas: LocalTrack[]): Promise<Room> {
  const sala = criarSala();
  try {
    await sala.connect(entrada.url, entrada.token);
    for (const f of faixas) await sala.localParticipant.publishTrack(f, { source: f.kind === Track.Kind.Video ? Track.Source.Camera : Track.Source.Microphone });
    return sala;
  } catch (e) {
    await sala.disconnect(false).catch(() => {});
    throw e;
  }
}
