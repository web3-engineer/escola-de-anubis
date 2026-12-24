"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { Denunciar } from "@/components/forum/Denunciar";
import { IconeCoracao, IconeEnviar, IconeMais, IconePontos } from "@/components/forum/Icones";
import { Folha } from "@/components/live/Folha";
import { IconeFechar, IconeOlho } from "@/components/live/Icones";
import { IconeComSom, IconePausa, IconeSemSom, IconeTocar } from "@/components/midia/Icones";
import { haQuanto } from "@/lib/forum/tempo";
import type { Autor } from "@/lib/forum/tipos";
import { enviarMensagem } from "@/lib/mensagens/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { apagarStory, lerStories, quemViu, verStory } from "@/lib/stories/acoes";
import { FOTO_MS, primeiroNovo, type Espectador, type Story } from "@/lib/stories/tipos";

/** A foto ou o vídeo na tela. Montado de novo a cada story (key): quem conta o tempo é ele. */
function Quadro({ st, parado, mudo, semSom, aoAndar, aoAcabar }: { st: Story; parado: boolean; mudo: boolean; /** O aparelho não deixou tocar com som. */ semSom: () => void; aoAndar: (parte: number) => void; aoAcabar: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [pronto, setPronto] = useState(false);
  const [falhou, setFalhou] = useState(false);
  const fim = useRef(aoAcabar), andar = useRef(aoAndar), calar = useRef(semSom);
  useEffect(() => { fim.current = aoAcabar; andar.current = aoAndar; calar.current = semSom; });

  // A foto (e o vídeo que não abriu) conta o próprio tempo, só enquanto não está parada.
  const passou = useRef(0);
  useEffect(() => {
    if (parado || (st.tipo === "video" ? !falhou : !pronto && !falhou)) return;
    let quadro = 0, antes = performance.now();
    const passo = (agora: number) => {
      passou.current += agora - antes;
      antes = agora;
      andar.current(Math.min(1, passou.current / FOTO_MS));
      if (passou.current >= FOTO_MS) fim.current();
      else quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [parado, pronto, falhou, st.tipo]);

  useEffect(() => {
    const v = video.current;
    if (!v) return;
    if (parado) return v.pause();
    v.muted = mudo;
    v.play().catch((e: unknown) => { if ((e as DOMException)?.name === "NotAllowedError" && !v.muted) { v.muted = true; calar.current(); void v.play().catch(() => {}); } });
  }, [parado, mudo]);

  return (
    <div className="story-quadro">
      {(st.capa ?? (st.tipo === "foto" ? st.url : null)) && <span aria-hidden className="story-fundo" style={{ backgroundImage: `url("${st.capa ?? st.url}")` }} />}
      {falhou ? <p className="story-recado">Este story não abriu. Confira a conexão.</p> : st.tipo === "foto" ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={st.url} alt={st.legenda || "Foto"} draggable={false} ref={(i) => { if (i?.complete && i.naturalWidth && !pronto) queueMicrotask(() => setPronto(true)); }} onLoad={() => setPronto(true)} onError={() => setFalhou(true)} />
      ) : (
        <video ref={video} src={st.url} poster={st.capa ?? undefined} playsInline preload="auto" aria-label={st.legenda || "Vídeo"} onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) aoAndar(v.currentTime / v.duration); }} onEnded={aoAcabar} onError={() => setFalhou(true)} />
      )}
    </div>
  );
}

type Props = { fila: Autor[]; inicial: Story[]; eu: string; /** Para onde ir ao fechar. */ voltar: string };

/** Os stories, um depois do outro e uma pessoa depois da outra. Toque nos lados para andar, segure para parar. */
export function VerStories({ fila, inicial, eu, voltar }: Props) {
  const router = useRouter();
  const [pessoa, setPessoa] = useState(0);
  const [guardados, setGuardados] = useState<Record<string, Story[]>>({ [fila[0]!.id]: inicial });
  const [n, setN] = useState(() => primeiroNovo(inicial));
  const [parte, setParte] = useState(0);
  const [segurando, setSegurando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [escrevendo, setEscrevendo] = useState(false);
  const [escondida, setEscondida] = useState(false);
  const [mudo, setMudo] = useState(false);
  const [folha, setFolha] = useState<"menu" | "vistas" | null>(null);
  const [gente, setGente] = useState<Espectador[] | null>(null);
  const [resposta, setResposta] = useState("");
  const [recado, setRecado] = useState<string>();
  const [ocupado, setOcupado] = useState(false);
  const toque = useRef<{ x: number; y: number; em: number } | null>(null);

  const quem = fila[pessoa]!;
  const lista = guardados[quem.id];
  const st = lista?.[n];
  const meu = quem.id === eu;
  const parado = segurando || pausado || escrevendo || escondida || folha !== null || ocupado;

  const fechar = () => router.push(voltar);
  const buscar = async (id: string): Promise<Story[]> => {
    if (guardados[id]) return guardados[id];
    const r = await chamarServidor(() => lerStories(id));
    const l = r.ok ? r.valor : [];
    setGuardados((g) => ({ ...g, [id]: l }));
    return l;
  };
  const irPara = (p: number, i: number) => { setPessoa(p); setN(i); setParte(0); setResposta(""); setRecado(undefined); setPausado(false); };
  async function outraPessoa(passo: 1 | -1) {
    for (let p = pessoa + passo; p >= 0 && p < fila.length; p += passo) {
      const l = await buscar(fila[p]!.id);
      // Quem apagou ou venceu nesse meio-tempo é pulado.
      if (l.length) return irPara(p, primeiroNovo(l));
    }
    if (passo === 1) fechar();
    else setParte(0);
  }
  const avancar = () => (lista && n < lista.length - 1 ? irPara(pessoa, n + 1) : void outraPessoa(1));
  const recuar = () => (n > 0 ? irPara(pessoa, n - 1) : void outraPessoa(-1));

  useEffect(() => { if (st && !meu) void chamarServidor(() => verStory(st.id)); }, [st, meu]);
  // A próxima pessoa já vem vindo: a passagem não espera a rede.
  const proxima = fila[pessoa + 1]?.id;
  const buscarAgora = useRef(buscar);
  useEffect(() => { buscarAgora.current = buscar; });
  useEffect(() => { if (proxima) void buscarAgora.current(proxima); }, [proxima]);
  useEffect(() => {
    const ver = () => setEscondida(document.hidden);
    document.addEventListener("visibilitychange", ver);
    return () => document.removeEventListener("visibilitychange", ver);
  }, []);
  const teclas = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    teclas.current = (e) => {
      if (folha || (e.target as HTMLElement).closest?.("input, textarea")) return;
      if (e.key === "ArrowRight") avancar();
      else if (e.key === "ArrowLeft") recuar();
      else if (e.key === "Escape") fechar();
      else if (e.key === " " && !(e.target as HTMLElement).closest?.("button, a")) { e.preventDefault(); setPausado((x) => !x); }
    };
  });
  useEffect(() => { const t = (e: KeyboardEvent) => teclas.current(e); addEventListener("keydown", t); return () => removeEventListener("keydown", t); }, []);

  function soltar(e: PointerEvent<HTMLDivElement>) {
    const t = toque.current;
    toque.current = null;
    setSegurando(false);
    if (!t) return;
    const dx = e.clientX - t.x, dy = e.clientY - t.y;
    if (dy > 90 && dy > Math.abs(dx)) return fechar();
    if (Math.abs(dx) > 60) return void outraPessoa(dx < 0 ? 1 : -1);
    // Segurou para olhar com calma: soltar só continua.
    if (e.timeStamp - t.em > 300 || Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
    if (pausado) return setPausado(false);
    const caixa = e.currentTarget.getBoundingClientRect();
    if (e.clientX - caixa.left < caixa.width * 0.33) recuar();
    else avancar();
  }

  const mudarStory = (m: Partial<Story>) => setGuardados((g) => ({ ...g, [quem.id]: (g[quem.id] ?? []).map((x) => (x.id === st?.id ? { ...x, ...m } : x)) }));
  function gostar() {
    if (!st) return;
    const novo = !st.gostei, id = st.id;
    mudarStory({ gostei: novo });
    void chamarServidor(() => verStory(id, novo)).then((r) => { if (!r.ok || !r.valor.ok) setGuardados((g) => ({ ...g, [quem.id]: (g[quem.id] ?? []).map((x) => (x.id === id ? { ...x, gostei: !novo } : x)) })); });
  }
  async function responder() {
    const t = resposta.trim();
    if (!t || !st || ocupado) return;
    setOcupado(true);
    const r = await chamarServidor(() => enviarMensagem(quem.id, `Sobre o seu story${st.legenda ? ` "${st.legenda.length > 60 ? `${st.legenda.slice(0, 60)}…` : st.legenda}"` : ""}: ${t}`));
    setOcupado(false);
    if (!r.ok || "erro" in r.valor) return setRecado(!r.ok ? r.erro : "erro" in r.valor ? r.valor.erro : undefined);
    setResposta("");
    setRecado("Mensagem enviada.");
    (document.activeElement as HTMLElement | null)?.blur();
  }
  async function abrirVistas() {
    if (!st) return;
    setGente(null);
    setFolha("vistas");
    const r = await chamarServidor(() => quemViu(st.id));
    setGente(r.ok ? r.valor : []);
  }
  async function apagar() {
    if (!st || !confirm("Apagar este story?")) return;
    setOcupado(true);
    const r = await chamarServidor(() => apagarStory(st.id));
    setOcupado(false);
    if (!r.ok || r.valor.erro) { setFolha(null); return setRecado(r.ok ? r.valor.erro : r.erro); }
    const resta = (lista ?? []).filter((x) => x.id !== st.id);
    if (!resta.length) return fechar();
    setGuardados((g) => ({ ...g, [quem.id]: resta }));
    setFolha(null);
    irPara(pessoa, Math.min(n, resta.length - 1));
  }

  return (
    <main className="story" aria-label={`Stories de ${quem.nome_exibicao}`}>
      <div className="story-palco" style={{ "--parte": parte } as CSSProperties}>
        {st && <Quadro key={st.id} st={st} parado={parado} mudo={mudo} semSom={() => setMudo(true)} aoAndar={setParte} aoAcabar={avancar} />}
        <div className="story-toque" aria-hidden onPointerDown={(e) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); toque.current = { x: e.clientX, y: e.clientY, em: e.timeStamp }; setSegurando(true); }} onPointerUp={soltar} onPointerCancel={() => { toque.current = null; setSegurando(false); }} onContextMenu={(e) => e.preventDefault()} />

        <header className="story-topo" data-some={segurando}>
          <div className="story-barras" role="img" aria-label={`Story ${n + 1} de ${lista?.length ?? 1}`}>{(lista ?? [null]).map((x, i) => <i key={x?.id ?? i} data-vez={i < n ? "foi" : i === n ? "agora" : "vem"} />)}</div>
          <div className="flex items-center gap-2.5">
            <Link href={`/membro/${quem.id}`} className="flex min-w-0 flex-1 items-center gap-2.5 text-white">
              <Avatar nome={quem.nome_exibicao} url={quem.avatar_url} tamanho={38} />
              <span className="min-w-0"><span className="block truncate font-titulo text-[0.98rem] leading-tight">{meu ? "Seu story" : quem.nome_exibicao}</span>{st && <time dateTime={st.criado_em} suppressHydrationWarning className="block text-xs text-white/80">{haQuanto(st.criado_em)}</time>}</span>
            </Link>
            <button type="button" className="story-botao" aria-label={pausado ? "Continuar" : "Pausar"} onClick={() => setPausado(!pausado)}>{pausado ? <IconeTocar tamanho={22} /> : <IconePausa tamanho={22} />}</button>
            {st?.tipo === "video" && <button type="button" className="story-botao" aria-label={mudo ? "Ligar o som" : "Tirar o som"} onClick={() => setMudo(!mudo)}>{mudo ? <IconeSemSom tamanho={22} /> : <IconeComSom tamanho={22} />}</button>}
            <button type="button" className="story-botao" aria-label="Opções" onClick={() => setFolha("menu")}><IconePontos /></button>
            <button type="button" className="story-botao" aria-label="Fechar" onClick={fechar}><IconeFechar /></button>
          </div>
        </header>

        <div className="story-pe" data-some={segurando}>
          {st?.legenda && <p className="story-legenda">{st.legenda}</p>}
          {recado && <p role="status" className="story-aviso">{recado}</p>}
          {meu ? (
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => void abrirVistas()} className="live-ficha gap-2"><IconeOlho />{st?.vistas ? `${st.vistas} ${st.vistas === 1 ? "pessoa viu" : "pessoas viram"}` : "Ninguém viu ainda"}</button>
              <Link href="/stories/novo" className="live-ficha gap-1.5"><IconeMais />Novo story</Link>
            </div>
          ) : (
            <form className="live-escrever" onSubmit={(e) => { e.preventDefault(); void responder(); }}>
              <div className="live-campo">
                <input value={resposta} onChange={(e) => setResposta(e.target.value)} onFocus={() => setEscrevendo(true)} onBlur={() => setEscrevendo(false)} maxLength={800} placeholder={`Responder a ${quem.nome_exibicao}`} aria-label={`Responder a ${quem.nome_exibicao}`} />
                {resposta.trim() && <button type="submit" aria-label="Enviar" disabled={ocupado} onPointerDown={(e) => e.preventDefault()}><IconeEnviar /></button>}
              </div>
              <button type="button" aria-pressed={st?.gostei ?? false} aria-label={st?.gostei ? "Tirar o coração" : "Ressoar"} onClick={gostar} className={`coracao grid h-11 w-11 place-items-center ${st?.gostei ? "text-[#ff5a45]" : "text-white"}`}><IconeCoracao cheio={st?.gostei} /></button>
            </form>
          )}
        </div>
        <button type="button" className="story-lado" data-lado="antes" aria-label="Story anterior" onClick={recuar}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m14.5 5-7 7 7 7" /></svg></button>
        <button type="button" className="story-lado" data-lado="depois" aria-label="Próximo story" onClick={avancar}><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden><path d="m9.5 5 7 7-7 7" /></svg></button>
      </div>

      {folha === "menu" && st && (
        <Folha titulo="Story" aoFechar={() => setFolha(null)}>
          <div className="live-menu">
            {meu ? <button type="button" onClick={() => void apagar()} disabled={ocupado} className="text-[#ffb3a3]">{ocupado ? "Apagando…" : "Apagar este story"}</button> : <Denunciar alvoTipo="story" alvoId={st.id} aberto />}
          </div>
        </Folha>
      )}
      {folha === "vistas" && (
        <Folha titulo="Quem viu" aoFechar={() => setFolha(null)}>
          {gente === null ? <p className="py-4 text-white/80">Abrindo…</p> : gente.length === 0 ? <p className="py-4 text-white/80">Ninguém viu ainda. Seu story fica no ar por 24 horas.</p> : (
            <ul className="mt-3 space-y-1">
              {gente.map((g) => <li key={g.pessoa.id}><Link href={`/membro/${g.pessoa.id}`} className="flex min-h-12 items-center gap-3"><Avatar nome={g.pessoa.nome_exibicao} url={g.pessoa.avatar_url} tamanho={38} /><span className="min-w-0 flex-1 truncate">{g.pessoa.nome_exibicao}</span>{g.gostei && <span className="text-[#ff5a45]"><IconeCoracao cheio /><span className="sr-only">ressoou</span></span>}</Link></li>)}
            </ul>
          )}
        </Folha>
      )}
    </main>
  );
}
