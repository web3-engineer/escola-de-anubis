"use client";

import { LocalVideoTrack, Track, type Room } from "livekit-client";
import { useEffect, useRef, useState, type PointerEvent } from "react";

/** A lousa viaja como vídeo de tela: todos na live veem os mesmos traços. */
export function Lousa({ sala, aoFechar }: { sala: Room; aoFechar: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const faixa = useRef<LocalVideoTrack | null>(null);
  const desenhando = useRef(false);
  const [ativa, setAtiva] = useState(false);
  const [erro, setErro] = useState("");
  const [texto, setTexto] = useState("");
  const [cor, setCor] = useState("#f6dfab");
  const limpar = () => { const c = canvas.current; const ctx = c?.getContext("2d"); if (c && ctx) { ctx.fillStyle = "#18332c"; ctx.fillRect(0, 0, c.width, c.height); } };
  useEffect(() => { limpar(); return () => { const f = faixa.current; if (f) { void sala.localParticipant.unpublishTrack(f); f.stop(); } }; }, [sala]);
  const iniciar = async () => {
    const c = canvas.current;
    if (!c || typeof c.captureStream !== "function") return setErro("Este navegador não permite transmitir a lousa. Tente compartilhar a tela.");
    if (sala.localParticipant.isScreenShareEnabled) return setErro("Pare o compartilhamento de tela antes de abrir a lousa.");
    try {
      const track = c.captureStream(15).getVideoTracks()[0];
      if (!track) throw new Error("sem vídeo");
      const f = new LocalVideoTrack(track);
      faixa.current = f;
      await sala.localParticipant.publishTrack(f, { source: Track.Source.ScreenShare });
      setAtiva(true); setErro("");
    } catch { faixa.current?.stop(); faixa.current = null; setErro("Não foi possível transmitir a lousa. Tente novamente."); }
  };
  const ponto = (e: PointerEvent<HTMLCanvasElement>) => { const r = e.currentTarget.getBoundingClientRect(); return { x: (e.clientX - r.left) * e.currentTarget.width / r.width, y: (e.clientY - r.top) * e.currentTarget.height / r.height }; };
  const comecar = (e: PointerEvent<HTMLCanvasElement>) => { const ctx = e.currentTarget.getContext("2d"); if (!ctx) return; e.currentTarget.setPointerCapture(e.pointerId); desenhando.current = true; const p = ponto(e); ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = cor; ctx.lineWidth = 5; };
  const mover = (e: PointerEvent<HTMLCanvasElement>) => { if (!desenhando.current) return; const ctx = e.currentTarget.getContext("2d"); if (!ctx) return; const p = ponto(e); ctx.lineTo(p.x, p.y); ctx.stroke(); };
  const escrever = () => { const ctx = canvas.current?.getContext("2d"); if (!ctx || !texto.trim()) return; ctx.fillStyle = cor; ctx.font = "36px sans-serif"; ctx.fillText(texto.trim().slice(0, 60), 50, 70, 1150); setTexto(""); };
  const imagem = (f?: File) => { if (!f) return; const url = URL.createObjectURL(f); const img = new Image(); img.onload = () => { const ctx = canvas.current?.getContext("2d"); if (ctx) { limpar(); const scale = Math.min(1280 / img.width, 720 / img.height); const w = img.width * scale, h = img.height * scale; ctx.drawImage(img, (1280-w)/2, (720-h)/2, w, h); } URL.revokeObjectURL(url); }; img.onerror = () => { URL.revokeObjectURL(url); setErro("Não foi possível abrir essa imagem."); }; img.src = url; };
  return <div className="fixed inset-0 z-[80] flex flex-col overflow-y-auto bg-[#111c19] p-3 text-white sm:p-5" role="dialog" aria-modal="true" aria-label="Lousa da live">
    <header className="mb-3 flex items-center justify-between gap-3"><div><h2 className="font-titulo text-xl text-[#ffd884]">Lousa</h2><p className="text-sm text-white/70">{ativa ? "Sua lousa está sendo transmitida para quem está na live." : "Prepare a lousa e comece a transmitir."}</p></div><button type="button" onClick={aoFechar} className="live-ficha">{ativa ? "Fechar e parar transmissão" : "Fechar lousa"}</button></header>
    <canvas ref={canvas} width={1280} height={720} className="mx-auto w-full max-w-5xl rounded-lg border border-white/20" style={{ touchAction: "none", aspectRatio: "16 / 9" }} onPointerDown={comecar} onPointerMove={mover} onPointerUp={() => { desenhando.current = false; }} onPointerCancel={() => { desenhando.current = false; }} aria-label="Área de desenho da lousa" />
    <div className="mx-auto mt-3 flex w-full max-w-5xl flex-wrap items-center gap-2">
      <label className="text-sm">Cor <input type="color" value={cor} onChange={(e) => setCor(e.target.value)} className="h-9 w-11 align-middle" /></label>
      <button type="button" className="live-ficha" onClick={limpar}>Limpar</button>
      <label className="live-ficha cursor-pointer">Abrir imagem ou slide<input type="file" accept="image/*" className="sr-only" onChange={(e) => { imagem(e.target.files?.[0]); e.target.value = ""; }} /></label>
      <input value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={60} placeholder="Escreva na lousa" className="min-w-40 flex-1 rounded-lg border border-white/30 bg-transparent px-3 py-2" />
      <button type="button" className="live-ficha" onClick={escrever}>Adicionar texto</button>
      {!ativa && <button type="button" className="live-ficha" data-forte="true" onClick={() => void iniciar()}>Transmitir lousa</button>}
    </div>
    {erro && <p role="alert" className="mx-auto mt-3 w-full max-w-5xl text-[#ffb3a3]">{erro}</p>}
  </div>;
}
