"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/forum/Avatar";
import { Denunciar } from "@/components/forum/Denunciar";
import { IconeEnviar } from "@/components/forum/Icones";
import { apagarDaLive, comentarNaLive, cuidarDe, fixarNaLive } from "@/lib/live/acoes";
import { MAX_COMENTARIO, type ComentarioLive } from "@/lib/live/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { IconeAlfinete } from "./Icones";

/** O que se pode fazer com um comentário: quem transmite cuida da conversa; quem assiste apaga o seu ou denuncia. */
function Opcoes({ live, c, souDono, euId, fixado, aoFechar, aoFalhar }: { live: string; c: ComentarioLive; souDono: boolean; euId: string; fixado: boolean; aoFechar: () => void; aoFalhar: (t: string) => void }) {
  const meu = c.autor.id === euId;
  // Fecha no toque; se o servidor recusar, o aviso aparece na conversa.
  const mandar = (acao: () => Promise<{ erro?: string }>) => { aoFechar(); void chamarServidor(acao).then((r) => { const erro = r.ok ? r.valor.erro : r.erro; if (erro) aoFalhar(erro); }); };
  const item = "block w-full py-2.5 text-left";
  return (
    <div className="live-opcoes" role="group" aria-label={`Opções do comentário de ${c.autor.nome_exibicao}`}>
      {souDono && <button type="button" className={item} onClick={() => mandar(() => fixarNaLive(live, fixado ? null : c.id))}>{fixado ? "Soltar do topo" : "Fixar no topo"}</button>}
      {(souDono || meu) && <button type="button" className={item} onClick={() => mandar(() => apagarDaLive(live, c.id))}>Apagar comentário</button>}
      {souDono && !meu && <button type="button" className={`${item} text-[#ff9b86]`} onClick={() => { if (confirm(`Retirar ${c.autor.nome_exibicao} desta live? A pessoa não consegue voltar.`)) mandar(() => cuidarDe(live, c.autor.id, "retirar")); }}>Retirar da live</button>}
      {!meu && <Link href={`/membro/${c.autor.id}`} target="_blank" className={item}>Ver perfil</Link>}
      {!meu && <Denunciar alvoTipo="live_comentario" alvoId={c.id} />}
      <button type="button" className={`${item} text-white/70`} onClick={aoFechar}>Fechar</button>
    </div>
  );
}

function Linha({ c, aoTocar, preso }: { c: ComentarioLive; aoTocar: () => void; preso?: boolean }) {
  return (
    <button type="button" onClick={aoTocar} className={`live-comentario ${preso ? "live-preso" : ""}`}>
      <Avatar nome={c.autor.nome_exibicao} url={c.autor.avatar_url} tamanho={30} />
      <span className="min-w-0 wrap-anywhere">
        <span className="block text-[0.8rem] text-white/75">{c.autor.nome_exibicao}{preso && <span className="ml-1.5 inline-block align-[-3px] text-[#ffd884] [&_svg]:h-4 [&_svg]:w-4"><IconeAlfinete /><span className="sr-only"> fixado</span></span>}</span>
        <span className="block leading-snug">{c.texto}</span>
      </span>
    </button>
  );
}

export function Conversa({ live, comentarios, fixado, aberta, souDono, euId, dentro, aoEnviar, children }: { live: string; comentarios: ComentarioLive[]; fixado: ComentarioLive | null; aberta: boolean; souDono: boolean; euId: string; dentro: boolean; aoEnviar: (c: ComentarioLive) => void; /** Os botões ao lado do campo. */ children: React.ReactNode }) {
  const lista = useRef<HTMLDivElement>(null);
  const noFim = useRef(true);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState("");
  const [escolhido, setEscolhido] = useState<ComentarioLive | null>(null);
  const ultimo = comentarios.at(-1)?.id;
  useEffect(() => { if (noFim.current) lista.current?.scrollTo({ top: lista.current.scrollHeight }); }, [ultimo]);
  useEffect(() => { if (!aviso) return; const t = setTimeout(() => setAviso(""), 4000); return () => clearTimeout(t); }, [aviso]);
  const pode = (aberta || souDono) && dentro;

  async function enviar() {
    const t = texto.trim();
    if (!t || enviando) return;
    setEnviando(true);
    const r = await chamarServidor(() => comentarNaLive(live, t));
    setEnviando(false);
    if (!r.ok) return setAviso(r.erro);
    if (r.valor.erro !== undefined) return setAviso(r.valor.erro);
    noFim.current = true;
    aoEnviar(r.valor.comentario);
    setTexto("");
  }
  return (
    <section className="live-conversa" aria-label="Comentários">
      {escolhido ? (
        <Opcoes live={live} c={escolhido} souDono={souDono} euId={euId} fixado={fixado?.id === escolhido.id} aoFechar={() => setEscolhido(null)} aoFalhar={setAviso} />
      ) : (
        <>
          {fixado && <Linha c={fixado} preso aoTocar={() => setEscolhido(fixado)} />}
          <div ref={lista} className="live-lista" role="log" aria-live="polite" onScroll={(e) => { const l = e.currentTarget; noFim.current = l.scrollHeight - l.scrollTop - l.clientHeight < 60; }}>
            {comentarios.map((c) => <Linha key={c.id} c={c} aoTocar={() => setEscolhido(c)} />)}
          </div>
        </>
      )}
      {aviso && <p role="alert" className="live-aviso">{aviso}</p>}
      <form className="live-escrever" onSubmit={(e) => { e.preventDefault(); void enviar(); }}>
        <label htmlFor="live-texto" className="sr-only">Comentar</label>
        <span className="live-campo">
          <input id="live-texto" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={MAX_COMENTARIO} autoComplete="off" enterKeyHint="send" disabled={!pode} placeholder={!aberta && !souDono ? "Comentários fechados" : "Comentar…"} />
          {texto.trim() && <button type="submit" disabled={enviando} aria-label="Enviar comentário"><IconeEnviar /></button>}
        </span>
        {children}
      </form>
    </section>
  );
}
