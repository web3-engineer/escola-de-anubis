"use client";

import { Track, type LocalVideoTrack, type Participant, type Room, type TrackPublication } from "livekit-client";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { IconeMicrofone } from "@/components/midia/Icones";
import { grade } from "@/lib/live/tipos";
import { verPresente } from "./useSala";

type Peca = { p: Participant; pub: TrackPublication | undefined; tela: boolean };

function Imagem({ pub, espelho, inteira }: { pub: TrackPublication; espelho: boolean; inteira: boolean }) {
  const alvo = useRef<HTMLVideoElement>(null);
  const faixa = pub.track;
  useEffect(() => {
    const v = alvo.current;
    if (!v || !faixa) return;
    faixa.attach(v);
    return () => { faixa.detach(v); };
  }, [faixa]);
  return <video ref={alvo} playsInline autoPlay muted className={`h-full w-full ${inteira ? "object-contain" : "object-cover"} ${espelho ? "-scale-x-100" : ""}`} />;
}

function Voz({ pub }: { pub: TrackPublication }) {
  const alvo = useRef<HTMLAudioElement>(null);
  const faixa = pub.track;
  useEffect(() => {
    const e = alvo.current;
    if (!e || !faixa) return;
    faixa.attach(e);
    return () => { faixa.detach(e); };
  }, [faixa]);
  return <audio ref={alvo} autoPlay />;
}

const ehFrontal = (pub: TrackPublication) => (pub.track as LocalVideoTrack | undefined)?.mediaStreamTrack.getSettings().facingMode !== "environment";

function Quadro({ peca: { p, pub, tela }, sozinho, nome = "baixo" }: { peca: Peca; sozinho: boolean; /** Onde cabe o nome sem ficar sob o cabeçalho nem sob os comentários. */ nome?: "baixo" | "alto" | "abaixo_do_topo" }) {
  const v = verPresente(p);
  const vendo = pub?.track && !pub.isMuted;
  return (
    <div className="live-quadro" data-falando={!sozinho && p.isSpeaking} data-tela={tela}>
      {vendo ? <Imagem pub={pub!} espelho={p.isLocal && !tela && ehFrontal(pub!)} inteira={tela} /> : <span className="grid h-full place-items-center"><Avatar nome={v.nome} url={v.avatar} tamanho={sozinho ? 132 : 76} anel /></span>}
      {(!sozinho || v.mudo) && !tela && (
        <span className="live-nome" data-lugar={nome}>{v.mudo && <span aria-label="microfone desligado" role="img"><IconeMicrofone cortado tamanho={15} /></span>}{!sozinho && v.nome}</span>
      )}
    </div>
  );
}

/** Quem transmite e os convidados. Com a tela compartilhada, ela ocupa o centro e os rostos ficam ao lado. */
export function Palco({ sala, todos }: { sala: Room; todos: Participant[] }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [larga, setLarga] = useState(false);
  useEffect(() => {
    const o = new ResizeObserver(([e]) => setLarga(e!.contentRect.width > e!.contentRect.height));
    o.observe(caixa.current!);
    return () => o.disconnect();
  }, []);
  const gente = todos.filter((p) => { const v = verPresente(p); return v.dono || v.palco === "no_palco"; }).sort((a, b) => Number(verPresente(b).dono) - Number(verPresente(a).dono)).slice(0, 4);
  const rostos: Peca[] = gente.map((p) => ({ p, pub: p.getTrackPublication(Track.Source.Camera), tela: false }));
  const tela = gente.map((p) => ({ p, pub: p.getTrackPublication(Track.Source.ScreenShare), tela: true })).find((x) => x.pub?.track && !x.pub.isMuted);
  const vozes = [...sala.remoteParticipants.values()].flatMap((p) => [...p.audioTrackPublications.values()].filter((t) => t.track));
  const { colunas, linhas } = grade(rostos.length, larga);
  return (
    <div ref={caixa} className="live-palco">
      {tela ? (
        <div className="live-com-tela" data-larga={larga}>
          <Quadro peca={tela} sozinho={false} />
          <div>{rostos.map((r) => <Quadro key={r.p.identity} peca={r} sozinho={false} />)}</div>
        </div>
      ) : (
        <div className="live-grade" style={{ gridTemplateColumns: `repeat(${colunas}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${linhas}, minmax(0, 1fr))` }}>
          {rostos.map((r, i) => <Quadro key={r.p.identity} peca={r} sozinho={rostos.length === 1} nome={linhas === 1 ? "abaixo_do_topo" : i < colunas ? "baixo" : "alto"} />)}
        </div>
      )}
      {vozes.map((t) => <Voz key={t.trackSid} pub={t} />)}
    </div>
  );
}
