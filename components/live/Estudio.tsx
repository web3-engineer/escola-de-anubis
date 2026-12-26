"use client";

import { createLocalTracks, Track, type LocalTrack, type LocalVideoTrack, type Room } from "livekit-client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { IconeMicrofone, IconeVideo } from "@/components/midia/Icones";
import type { Autor } from "@/lib/forum/tipos";
import { abrirLive, comecar } from "@/lib/live/acoes";
import { HORAS_MAX, MAX_TITULO, type ConversaLive, type LiveVista } from "@/lib/live/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { IconeFechar, IconeVirar } from "./Icones";
import { Sala } from "./Sala";
import { CAMERA, transmitir } from "./useSala";

const VAZIA: ConversaLive = { comentarios: [], fixado: null, aberta: true };
const porQue = (e: unknown) => {
  const nome = e instanceof DOMException ? e.name : "";
  if (nome === "NotAllowedError") return "A câmera e o microfone estão bloqueados. Libere os dois para este site nas permissões do navegador.";
  if (nome === "NotFoundError") return "Não encontrei câmera nem microfone neste aparelho.";
  if (nome === "NotReadableError") return "Outro aplicativo está usando a câmera ou o microfone. Feche-o e tente de novo.";
  return "Não consegui ligar a câmera e o microfone.";
};

/** Antes de ir ao ar: a pessoa se vê, escreve o título e escolhe se grava. `voltar`: a live já está no ar e a página recarregou. */
export function Estudio({ eu, publica = false, privada = false, abrirLousa = false, voltar, conversa, bloqueados }: { eu: Autor; privada?: boolean; abrirLousa?: boolean; /** Só de quem publica no feed a gravação vira publicação. */ publica?: boolean; voltar?: LiveVista; conversa?: ConversaLive; bloqueados: string[] }) {
  const video = useRef<HTMLVideoElement>(null);
  const faixas = useRef<LocalTrack[]>([]);
  const entregues = useRef(false);
  const [estado, setEstado] = useState<"ligando" | "pronto" | "erro">("ligando");
  const [erro, setErro] = useState("");
  const [vez, setVez] = useState(0);
  const [titulo, setTitulo] = useState("");
  const [gravar, setGravar] = useState(publica);
  const [cam, setCam] = useState(false);
  const [mic, setMic] = useState(false);
  const [atras, setAtras] = useState(false);
  const [indo, setIndo] = useState(false);
  const [noAr, setNoAr] = useState<{ live: LiveVista; sala: Room } | null>(null);

  const deVideo = () => faixas.current.find((f): f is LocalVideoTrack => f.kind === Track.Kind.Video);
  useEffect(() => {
    let vivo = true, minhas: LocalTrack[] = [];
    (async () => {
      try {
        // Sem câmera, a live vai só com a voz.
        minhas = await createLocalTracks({ audio: true, video: { ...CAMERA, facingMode: "user" } }).catch(async (e: unknown) => { if (e instanceof DOMException && e.name === "NotFoundError") return createLocalTracks({ audio: true, video: false }); throw e; });
        if (!vivo) return minhas.forEach((f) => f.stop());
        faixas.current = minhas;
        const v = minhas.find((f) => f.kind === Track.Kind.Video);
        if (v && video.current) v.attach(video.current);
        setCam(!!v);
        setMic(minhas.some((f) => f.kind === Track.Kind.Audio));
        setEstado("pronto");
      } catch (e) {
        if (!vivo) return;
        setErro(porQue(e));
        setEstado("erro");
      }
    })();
    return () => { vivo = false; if (!entregues.current) minhas.forEach((f) => f.stop()); };
  }, [vez]);

  const alternar = async (tipo: Track.Kind, ligar: boolean) => {
    const f = faixas.current.find((x) => x.kind === tipo);
    if (!f) return;
    if (ligar) await f.unmute();
    else await f.mute();
    if (tipo === Track.Kind.Video) setCam(ligar);
    else setMic(ligar);
  };
  const virar = async () => {
    try { await deVideo()?.restartTrack({ facingMode: atras ? "user" : "environment" }); setAtras(!atras); } catch { setErro("Este aparelho não tem outra câmera."); }
  };

  async function ir() {
    setIndo(true);
    setErro("");
    const falhar = (t: string) => { setErro(t); setIndo(false); };
    const r = await chamarServidor(() => abrirLive(titulo, gravar));
    if (!r.ok) return falhar(r.erro);
    if (r.valor.erro !== undefined) return falhar(r.valor.erro);
    const { id, entrada, jaNoAr } = r.valor;
    let sala: Room;
    try {
      sala = await transmitir(entrada, faixas.current);
    } catch {
      return falhar("Não consegui conectar a sua câmera à sala. Confira a internet e tente de novo.");
    }
    const m = deVideo()?.mediaStreamTrack.getSettings();
    const retrato = m?.width && m.height ? m.height > m.width : innerHeight > innerWidth;
    const c = jaNoAr ? null : await chamarServidor(() => comecar(id, retrato));
    if (c && (!c.ok || c.valor.erro !== undefined)) {
      await sala.disconnect(false);
      return falhar(c.ok ? (c.valor.erro ?? "") : c.erro);
    }
    entregues.current = true;
    const inicio = c?.ok && c.valor.erro === undefined ? c.valor : null;
    setNoAr({ sala, live: voltar?.id === id ? voltar : { id, dono: eu, titulo: titulo.trim(), estado: "ao_vivo", comentarios_abertos: true, gravar: inicio?.gravando ?? false, comecou_em: inicio?.comecou_em ?? new Date().toISOString() } });
  }

  if (noAr) return <Sala live={noAr.live} conversa={conversa ?? VAZIA} eu={eu} sigo bloqueados={bloqueados} pronta={noAr.sala} abrirLousa={abrirLousa} />;
  return (
    <main className="live live-estudio">
      <div className="live-video">
        <video ref={video} playsInline autoPlay muted className={`h-full w-full object-cover ${atras ? "" : "-scale-x-100"} ${cam ? "" : "invisible"}`} />
        {!cam && estado !== "ligando" && <span className="absolute inset-0 grid place-items-center"><Avatar nome={eu.nome_exibicao} url={eu.avatar_url} tamanho={132} anel /></span>}
        {estado === "ligando" && <p role="status" className="live-recado">Permita a câmera e o microfone para se ver aqui.</p>}
      </div>
      <header className="live-topo">
        <h1 className="flex-1 font-titulo text-lg">{voltar ? "Sua live está no ar" : "Nova live"}</h1>
        <Link href="/forum" aria-label="Sair" className="live-botao"><IconeFechar /></Link>
      </header>
      <form className="live-preparo" onSubmit={(e) => { e.preventDefault(); void ir(); }}>
        {estado === "pronto" && (
          <div className="flex justify-center gap-3">
            <button type="button" aria-pressed={mic} aria-label={mic ? "Desligar o microfone" : "Ligar o microfone"} onClick={() => void alternar(Track.Kind.Audio, !mic)} className="live-botao" data-desligado={!mic}><IconeMicrofone cortado={!mic} /></button>
            <button type="button" aria-pressed={cam} aria-label={cam ? "Desligar a câmera" : "Ligar a câmera"} onClick={() => void alternar(Track.Kind.Video, !cam)} className="live-botao" data-desligado={!cam}><IconeVideo cortado={!cam} /></button>
            {cam && <button type="button" aria-label="Virar a câmera" onClick={() => void virar()} className="live-botao"><IconeVirar /></button>}
          </div>
        )}
        {!voltar && (
          <>
            <label htmlFor="live-titulo" className="sr-only">Título da live</label>
            <input id="live-titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={MAX_TITULO} autoComplete="off" placeholder="Sobre o que é a live?" className="live-titulo" />
            {publica && <label className="flex cursor-pointer items-center gap-3 py-1">
              <input type="checkbox" checked={gravar} onChange={(e) => setGravar(e.target.checked)} className="h-5 w-5 accent-[#ffd884]" />
              <span>Gravar e publicar depois</span>
            </label>}
          </>
        )}
        {erro && <p role="alert" className="text-[#ffb3a3]">{erro}</p>}
        {estado === "erro" ? (
          <button type="button" onClick={() => { setErro(""); setEstado("ligando"); setVez((v) => v + 1); }} className="live-comecar">Tentar de novo</button>
        ) : (
          <button type="submit" disabled={estado !== "pronto" || indo} className="live-comecar">{indo ? "Abrindo a sala…" : voltar ? "Voltar para a live" : "Começar a live"}</button>
        )}
        {!voltar && <p className="text-center text-sm text-white/65">{privada ? "Somente os alunos da sua turma podem assistir. Esta live não será gravada." : "Quem segue você é avisado na hora."} Cada live vai até {HORAS_MAX} horas.</p>}
      </form>
    </main>
  );
}
