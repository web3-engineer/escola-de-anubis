"use client";

import { Track, type LocalVideoTrack, type Room } from "livekit-client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { Denunciar } from "@/components/forum/Denunciar";
import { IconeCoracao, IconePontos } from "@/components/forum/Icones";
import { IconeMicrofone, IconeSemSom, IconeVideo } from "@/components/midia/Icones";
import { seguir } from "@/lib/forum/acoes";
import type { Autor } from "@/lib/forum/tipos";
import { abrirComentarios, descartarGravacao, encerrar, mudarMeuLugar, resumoDaLive } from "@/lib/live/acoes";
import type { ConversaLive, LiveVista, ResumoLive } from "@/lib/live/tipos";
import { relogio } from "@/lib/midia/regras";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Conversa } from "./Conversa";
import { Folha } from "./Folha";
import { IconeCompartilhar, IconeFechar, IconeGente, IconeMao, IconeOlho, IconeTela, IconeVirar } from "./Icones";
import { Palco } from "./Palco";
import { Lousa } from "./Lousa";
import { Presentes } from "./Presentes";
import { useSala, verPresente } from "./useSala";

function Tempo({ desde }: { desde: string }) {
  const [agora, setAgora] = useState<number | null>(null);
  useEffect(() => { const bater = () => setAgora(Date.now()); const t = setInterval(bater, 1000); queueMicrotask(bater); return () => clearInterval(t); }, []);
  return <span className="tabular-nums">{relogio(agora === null ? 0 : (agora - new Date(desde).getTime()) / 1000)}</span>;
}

/** O que fica depois: para quem transmitiu, os números e a gravação; para quem assistiu, o caminho de volta. */
export function Fim({ live, souDono, resumo, titulo, mural }: { live: LiveVista; souDono: boolean; resumo?: ResumoLive | null; titulo?: string; mural?: string | null }) {
  const [tirou, setTirou] = useState<"nao" | "indo" | "sim" | "erro">("nao");
  const numeros: [string, string][] = resumo ? [[relogio(resumo.segundos), "no ar"], [String(resumo.pessoas), resumo.pessoas === 1 ? "pessoa passou" : "pessoas passaram"], [String(resumo.pico), "ao mesmo tempo"], [String(resumo.comentarios), resumo.comentarios === 1 ? "comentário" : "comentários"], [String(resumo.coracoes), resumo.coracoes === 1 ? "coração" : "corações"]] : [];
  return (
    <main className="live-fim">
      <Avatar nome={live.dono.nome_exibicao} url={live.dono.avatar_url} tamanho={104} anel />
      <h1 className="mt-5 font-titulo text-2xl text-balance text-[#ffd884]">{titulo ?? (souDono ? "Sua live terminou" : "A live terminou")}</h1>
      {live.titulo && <p className="mt-1 font-leitura text-xl text-white/85">{live.titulo}</p>}
      {numeros.length > 0 && <dl className="mt-7 grid w-full max-w-sm grid-cols-2 gap-y-5">{numeros.map(([n, r]) => <div key={r} className="flex flex-col-reverse first:col-span-2"><dt className="text-sm text-white/70">{r}</dt><dd className="font-titulo text-2xl">{n}</dd></div>)}</dl>}
      {souDono && resumo?.gravando && !mural && (
        <div className="mt-7 max-w-sm">
          {tirou === "sim" ? <p role="status">A gravação não vai ser publicada.</p> : (
            <>
              <p className="text-white/85">A gravação está sendo preparada e vai ser publicada em alguns minutos.</p>
              <button type="button" disabled={tirou === "indo"} className="mt-1 py-2 text-white/70 underline underline-offset-4 hover:text-white" onClick={async () => { setTirou("indo"); const r = await chamarServidor(() => descartarGravacao(live.id)); setTirou(r.ok && !r.valor.erro ? "sim" : "erro"); }}>Não publicar a gravação</button>
              {tirou === "erro" && <p role="alert" className="text-[#ffb3a3]">Não deu certo agora. Tente de novo.</p>}
            </>
          )}
        </div>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {mural && <Link href={`/forum/p/${mural}`} className="live-ficha" data-forte="true">Ver a gravação</Link>}
        <Link href={`/membro/${live.dono.id}`} className="live-ficha">{souDono ? "Meu perfil" : `Perfil de ${live.dono.nome_exibicao}`}</Link>
        <Link href="/forum" className="live-ficha">Ir para o Fórum</Link>
      </div>
    </main>
  );
}

/** A live no ar, para quem transmite e para quem assiste. */
export function Sala({ live, conversa, eu, sigo: sigoInicial, bloqueados, pronta, abrirLousa = false }: { abrirLousa?: boolean; live: LiveVista; conversa: ConversaLive; eu: Autor; sigo: boolean; bloqueados: string[]; pronta?: Room }) {
  const souDono = eu.id === live.dono.id;
  const s = useSala({ id: live.id, inicial: conversa, pronta, bloqueados });
  const [folha, setFolha] = useState<"" | "pessoas" | "mais" | "sair">("");
  const [aviso, setAviso] = useState("");
  const [lousa, setLousa] = useState(abrirLousa);
  const [sigo, setSigo] = useState(sigoInicial);
  const [resumo, setResumo] = useState<ResumoLive | null | undefined>(undefined);
  const [encerrando, setEncerrando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [recusei, setRecusei] = useState(false);
  const toque = useRef(0);
  const dizer = (t: string | undefined) => { if (t) setAviso(t); };
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 5000); return () => clearTimeout(t); }, [aviso]);

  // A sala fecha antes de a resposta chegar, ou a live foi encerrada por fora (tempo esgotado, moderação): os números vêm à parte.
  const { fase } = s;
  useEffect(() => {
    if (fase !== "fim" || !souDono || encerrando || resumo !== undefined) return;
    void chamarServidor(() => resumoDaLive(live.id)).then((r) => setResumo(r.ok ? r.valor : null));
  }, [fase, souDono, encerrando, resumo, live.id]);

  const gente = s.todos.map(verPresente);
  const meu = gente.find((p) => p.id === eu.id);
  const noPalco = souDono || meu?.palco === "no_palco";
  const convidado = !souDono && meu?.palco === "convidado";
  const pediu = meu?.palco === "pediu";
  const pedidos = gente.filter((p) => p.palco === "pediu").length;
  const assistindo = gente.filter((p) => !p.dono).length;
  const donoAqui = gente.some((p) => p.dono);
  const dentro = s.fase === "dentro";
  const cam = s.eu.getTrackPublication(Track.Source.Camera);
  const camLigada = !!cam?.track && !cam.isMuted, micLigado = s.eu.isMicrophoneEnabled, telaLigada = s.eu.isScreenShareEnabled;
  const podeTela = typeof navigator !== "undefined" && !!navigator.mediaDevices && "getDisplayMedia" in navigator.mediaDevices;

  const aparelho = async (f: () => Promise<unknown>, falha: string) => {
    setOcupado(true);
    try { await f(); } catch (e) { if (!(e instanceof DOMException && e.name === "NotAllowedError" && falha === "tela")) setAviso(falha === "tela" ? "Não consegui compartilhar a tela." : `${falha} Confira as permissões do navegador.`); }
    setOcupado(false);
  };
  const lugar = async (para: Parameters<typeof mudarMeuLugar>[1]) => {
    setOcupado(true);
    const r = await chamarServidor(() => mudarMeuLugar(live.id, para));
    setOcupado(false);
    const erro = r.ok ? r.valor.erro : r.erro;
    dizer(erro);
    return !erro;
  };
  const subir = async (comCamera: boolean) => {
    setAviso("");
    if (!(await lugar("entrar"))) return;
    // A permissão chega pela sala um instante depois da resposta do servidor.
    for (let i = 0; i < 50 && !s.eu.permissions?.canPublish; i++) await new Promise((ok) => setTimeout(ok, 100));
    await aparelho(async () => { await s.eu.setMicrophoneEnabled(true); if (comCamera) await s.eu.setCameraEnabled(true); }, "Não consegui ligar a câmera ou o microfone.");
  };
  const virar = () => aparelho(async () => {
    const t = cam?.track as LocalVideoTrack | undefined;
    if (!t) return;
    const atras = t.mediaStreamTrack.getSettings().facingMode === "environment";
    await t.restartTrack({ facingMode: atras ? "user" : "environment" });
  }, "Não consegui virar a câmera.");
  const compartilhar = async () => {
    const url = `${location.origin}/live/${live.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `${live.dono.nome_exibicao} ao vivo na Escola`, url });
      else { await navigator.clipboard.writeText(url); setAviso("Link copiado."); }
    } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setAviso("Não consegui copiar o link."); }
  };
  const terminar = async () => {
    setEncerrando(true);
    const r = await chamarServidor(() => encerrar(live.id));
    setEncerrando(false);
    if (!r.ok) return dizer(r.erro);
    if (r.valor.erro !== undefined) return dizer(r.valor.erro);
    setResumo(r.valor.resumo);
    s.sala.localParticipant.trackPublications.forEach((p) => p.track?.stop());
    s.setFase("fim");
  };

  if (s.fase === "fim" && souDono && resumo === undefined) return <main className="live-fim"><p role="status">Encerrando a live…</p></main>;
  if (s.fase === "fim") return <Fim live={live} souDono={souDono} resumo={resumo} />;
  if (s.fase === "retirada" || s.fase === "recusada") return <Fim live={live} souDono={false} titulo={s.recusa || "Quem transmite tirou você desta live."} />;
  if (s.fase === "outro_lugar") return <Fim live={live} souDono={false} titulo="Você abriu esta live em outro lugar" />;

  return (
    <main className="live">
      <div
        className="live-video"
        onClick={(e) => {
          if (e.timeStamp - toque.current < 320 && dentro) { toque.current = 0; s.ressoar(); } else toque.current = e.timeStamp;
        }}
      >
        <Palco sala={s.sala} todos={s.todos} />
        {(s.fase === "entrando" || s.fase === "voltando") && <p role="status" className="live-recado">{s.fase === "entrando" ? "Entrando na live…" : "A conexão oscilou. Voltando…"}</p>}
        {s.fase === "caiu" && <div role="alert" className="live-recado"><p>A conexão caiu.</p>{pronta ? <a href={`/live/${live.id}`} className="live-ficha mt-3" data-forte="true">Voltar para a live</a> : <button type="button" onClick={() => void s.entrar()} className="live-ficha mt-3" data-forte="true">Entrar de novo</button>}</div>}
        {dentro && !donoAqui && <p role="status" className="live-recado">{live.dono.nome_exibicao} saiu por um instante. Aguarde um pouco: a live continua se a conexão voltar.</p>}
        {dentro && s.precisaToque && <button type="button" onClick={s.ouvir} className="live-recado"><IconeSemSom tamanho={30} /><span className="mt-2 block">Toque para ouvir</span></button>}
        <div aria-hidden className="live-pulsos">{s.pulsos.map((p) => <span key={p.k} style={{ "--d": p.desvio } as React.CSSProperties}><IconeCoracao cheio /></span>)}</div>
      </div>

      <header className="live-topo">
        <Avatar nome={live.dono.nome_exibicao} url={live.dono.avatar_url} tamanho={38} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-titulo text-[0.98rem] leading-tight">{live.dono.nome_exibicao}</h1>
          {live.titulo && <p className="truncate text-sm text-white/80">{live.titulo}</p>}
        </div>
        {!souDono && noPalco && <button type="button" disabled={ocupado} onClick={() => void lugar("sair")} className="live-ficha">Sair do palco</button>}
        {!souDono && !noPalco && !sigo && <button type="button" onClick={() => { setSigo(true); void chamarServidor(() => seguir(live.dono.id, true)).then((r) => { if (!r.ok) setSigo(false); }); }} className="live-ficha" data-forte="true">Seguir</button>}
        {souDono ? <button type="button" onClick={() => setFolha("sair")} className="live-ficha live-encerrar">Encerrar</button> : <Link href="/forum" aria-label="Sair da live" className="live-botao"><IconeFechar /></Link>}
        <p className="live-estado">
          <span className="live-selo">Ao vivo</span>
          {souDono && live.comecou_em && <Tempo desde={live.comecou_em} />}
          <button type="button" onClick={() => setFolha("pessoas")} aria-label={`${assistindo} ${assistindo === 1 ? "pessoa assistindo" : "pessoas assistindo"}${souDono && pedidos ? `, ${pedidos} querendo entrar` : ""}. Ver quem`} className="live-contagem"><IconeOlho />{assistindo}{souDono && pedidos > 0 && <span className="live-pedidos">{pedidos}</span>}</button>
          {souDono && live.gravar && !s.semGravacao && s.sala.isRecording && <span className="text-white/75">Gravando</span>}
          {souDono && live.gravar && s.semGravacao && <span className="text-[#ffcf8a]">Sem gravação desta vez</span>}
        </p>
      </header>

      <Conversa live={live.id} comentarios={s.comentarios} fixado={s.fixado} aberta={s.aberta} souDono={souDono} euId={eu.id} dentro={dentro} aoEnviar={s.somar}>
        {!noPalco && <button type="button" disabled={!dentro || ocupado} onClick={() => void lugar(pediu ? "desistir" : "pedir").then((ok) => { if (ok && !pediu) setAviso("Pedido enviado. Se aceitarem, você escolhe se entra com câmera."); })} aria-pressed={pediu} aria-label={pediu ? "Baixar a mão" : "Pedir para entrar na live"} className="live-botao"><IconeMao /></button>}
        <button type="button" onClick={() => setFolha("mais")} aria-label="Mais opções" className="live-botao"><IconePontos /></button>
        <button type="button" disabled={!dentro} onClick={s.ressoar} aria-label="Mandar um coração" className="live-botao"><IconeCoracao cheio /></button>
      </Conversa>

      {noPalco && (
        <div className="live-controles" role="group" aria-label="Câmera e microfone">
          <button type="button" disabled={ocupado || !dentro} aria-pressed={micLigado} aria-label={micLigado ? "Desligar o microfone" : "Ligar o microfone"} onClick={() => void aparelho(() => s.eu.setMicrophoneEnabled(!micLigado), "Não consegui ligar o microfone.")} className="live-botao" data-desligado={!micLigado}><IconeMicrofone cortado={!micLigado} /></button>
          <button type="button" disabled={ocupado || !dentro} aria-pressed={camLigada} aria-label={camLigada ? "Desligar a câmera" : "Ligar a câmera"} onClick={() => void aparelho(() => s.eu.setCameraEnabled(!camLigada), "Não consegui ligar a câmera.")} className="live-botao" data-desligado={!camLigada}><IconeVideo cortado={!camLigada} /></button>
          {camLigada && <button type="button" disabled={ocupado || !dentro} aria-label="Virar a câmera" onClick={() => void virar()} className="live-botao"><IconeVirar /></button>}
          {podeTela && <button type="button" disabled={ocupado || !dentro} aria-pressed={telaLigada} aria-label={telaLigada ? "Parar de compartilhar a tela" : "Compartilhar a tela"} onClick={() => void aparelho(() => s.eu.setScreenShareEnabled(!telaLigada, { audio: true }), "tela")} className="live-botao" data-ligado={telaLigada}><IconeTela /></button>}
        </div>
      )}
      {noPalco && dentro && <button type="button" onClick={() => setLousa(true)} className="live-ficha absolute bottom-24 left-3 z-10">Lousa</button>}
      {lousa && noPalco && dentro && <Lousa sala={s.sala} aoFechar={() => setLousa(false)} />}
      {aviso && <p role="alert" className="live-toast">{aviso}</p>}

      {folha === "pessoas" && <Presentes live={live.id} gente={gente} souDono={souDono} aoFechar={() => setFolha("")} />}
      {folha === "mais" && (
        <Folha titulo="Opções" aoFechar={() => setFolha("")}>
          <ul className="live-menu">
            <li><button type="button" onClick={() => { setFolha(""); void compartilhar(); }}><IconeCompartilhar />Compartilhar a live</button></li>
            <li><button type="button" onClick={() => setFolha("pessoas")}><IconeGente />Ver quem está aqui</button></li>
            {souDono && <li><button type="button" onClick={() => { setFolha(""); void chamarServidor(() => abrirComentarios(live.id, !s.aberta)).then((r) => dizer(r.ok ? r.valor.erro : r.erro)); }}><IconeFechar />{s.aberta ? "Fechar os comentários" : "Abrir os comentários"}</button></li>}
            {!souDono && <li className="px-1 pt-2"><Denunciar alvoTipo="live" alvoId={live.id} /></li>}
          </ul>
        </Folha>
      )}
      {folha === "sair" && (
        <Folha titulo="Encerrar a live?" aoFechar={() => setFolha("")}>
          <p className="mt-2 text-white/80">Ela termina para todo mundo{live.gravar && !s.semGravacao ? " e a gravação vai ser publicada" : ""}.</p>
          <div className="mt-5 flex gap-3"><button type="button" disabled={encerrando} onClick={() => void terminar()} className="live-ficha live-encerrar">{encerrando ? "Encerrando…" : "Encerrar agora"}</button><button type="button" onClick={() => setFolha("")} className="live-ficha">Continuar no ar</button></div>
        </Folha>
      )}
      {convidado && !recusei && dentro && (
        <Folha titulo="Você foi chamado para a live" aoFechar={() => { setRecusei(true); void lugar("sair").then(() => setRecusei(false)); }}>
          <p className="mt-2 text-white/80">Todo mundo que assiste vai ver e ouvir você{live.gravar ? ", e a gravação pode ser publicada" : ""}.</p>
          <div className="mt-5 flex flex-wrap gap-3">
            <button type="button" disabled={ocupado} onClick={() => void subir(true)} className="live-ficha" data-forte="true">Entrar com câmera</button>
            <button type="button" disabled={ocupado} onClick={() => void subir(false)} className="live-ficha">Só com voz</button>
            <button type="button" disabled={ocupado} onClick={() => void lugar("sair")} className="live-ficha">Agora não</button>
          </div>
        </Folha>
      )}
    </main>
  );
}
