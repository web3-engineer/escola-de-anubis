"use client";

import Link from "next/link";
import { useState } from "react";
import { ressoar } from "@/lib/forum/acoes";
import { haQuanto } from "@/lib/forum/tempo";
import { TIPOS_POST, type Comentario, type PostVisto } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Som } from "@/components/midia/Som";
import { Avatar } from "./Avatar";
import { Comentarios } from "./Comentarios";
import { Galeria } from "./Galeria";
import { IconeComentario, IconeCoracao } from "./Icones";
import { MenuPost } from "./MenuPost";

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));

const ROTULOS_CADERNO: Record<string, string> = {
  contexto: "Contexto",
  intencao: "Intenção",
  setSetting: "Set e setting",
  sentiu: "O que senti",
  deuErrado: "O que deu errado",
  integrou: "O que integrei",
  referencias: "Referências",
};
/** Legenda maior que isso fica dobrada no feed. */
const LONGA = 220;

/** Uma publicação: quem, a imagem (ou as palavras em destaque), o coração, a legenda e a conversa. */
export function Post({ p, comentarios, aoApagar }: { p: PostVisto; /** Na página da publicação, a conversa já vem aberta. */ comentarios?: Comentario[]; aoApagar: () => void }) {
  const [ressoei, setRessoei] = useState(p.euRessoei);
  const [quantos, setQuantos] = useState(p.comentarios);
  const [conversa, setConversa] = useState<"fechada" | "aberta" | "escrever">(comentarios ? "aberta" : "fechada");
  const [inteira, setInteira] = useState(comentarios !== undefined);
  const total = p.ressoa - Number(p.euRessoei) + Number(ressoei);
  const nome = p.autor.nome_exibicao;
  const mudar = (ligar: boolean) => {
    if (ligar === ressoei) return;
    setRessoei(ligar);
    void chamarServidor(() => ressoar(p.id, ligar)).then((r) => { if (!r.ok || !r.valor.ok) setRessoei(!ligar); });
  };
  const soTexto = p.pecas.length === 0;
  // Só o áudio e as palavras: as palavras viram legenda do som.
  const soAudio = soTexto && !!p.audio;
  const dobrada = !inteira && (p.texto.length > LONGA || p.texto.split("\n").length > 6);

  return (
    <article className="publicacao" aria-label={`Publicação de ${nome}`}>
      <header className="flex items-center gap-3 px-4 py-3">
        <Link href={`/membro/${p.autor.id}`} aria-hidden tabIndex={-1}><Avatar nome={nome} url={p.autor.avatar_url} tamanho={38} /></Link>
        <div className="min-w-0">
          <Link href={`/membro/${p.autor.id}`} className="block truncate font-titulo text-[0.98rem] leading-tight text-pergaminho hover:text-ouro">{nome}</Link>
          <p className="truncate text-xs text-cinza">
            {p.tipo !== "momento" && <span className="text-ouro">{TIPOS_POST[p.tipo]}</span>}
            {p.tipo !== "momento" && p.local_texto && ", "}
            {p.local_texto}
          </p>
        </div>
        <MenuPost postId={p.id} meu={p.meu} aoApagar={aoApagar} />
      </header>

      {soAudio ? null : soTexto ? (
        <div className="publicacao-palavras" data-tipo={p.tipo}>
          <p className={`font-leitura whitespace-pre-line wrap-anywhere ${p.texto.length < 140 ? "text-center text-[1.55rem] leading-snug text-balance" : "text-[1.22rem] leading-relaxed"} ${dobrada ? "line-clamp-[9]" : ""}`}>{p.texto}</p>
          {dobrada && <button type="button" onClick={() => setInteira(true)} className="mt-2 text-sm text-[#ffd884]">Ler tudo</button>}
        </div>
      ) : (
        <Galeria pecas={p.pecas} autor={nome} aoTocarDuas={() => mudar(true)} />
      )}
      {p.audio && <div className={soAudio ? "publicacao-som" : "px-4 pt-3"} data-tipo={p.tipo}><Som audio={p.audio} autor={nome} /></div>}

      <div className="px-4 pt-1.5 pb-3">
        <div className="-ml-2 flex items-center">
          <button type="button" aria-pressed={ressoei} aria-label={ressoei ? "Deixar de ressoar" : "Ressoar"} onClick={() => mudar(!ressoei)} className={`coracao flex h-11 w-11 items-center justify-center ${ressoei ? "text-[#ff5a45]" : "text-pergaminho hover:text-ouro"}`}><IconeCoracao cheio={ressoei} /></button>
          <button type="button" aria-label="Comentar" aria-expanded={conversa !== "fechada"} onClick={() => setConversa(conversa === "fechada" ? "escrever" : comentarios ? "aberta" : "fechada")} className="flex h-11 w-11 items-center justify-center text-pergaminho hover:text-ouro"><IconeComentario /></button>
          <Link href={`/forum/p/${p.id}`} className="ml-auto text-xs text-cinza hover:text-pergaminho"><time dateTime={p.criado_em} suppressHydrationWarning title={quando(p.criado_em)}>{haQuanto(p.criado_em)}</time></Link>
        </div>
        {total > 0 && <p className="text-sm text-pergaminho">Ressoou em {total} {total === 1 ? "pessoa" : "pessoas"}</p>}
        {(!soTexto || soAudio) && p.texto && (
          <div className="mt-1">
            <p className={`font-leitura text-[1.12rem] leading-snug whitespace-pre-line wrap-anywhere text-pergaminho/95 ${dobrada ? "line-clamp-3" : ""}`}>
              <Link href={`/membro/${p.autor.id}`} className="mr-1.5 font-titulo text-[0.95rem] text-pergaminho hover:text-ouro">{nome}</Link>
              {p.texto}
            </p>
            {dobrada && <button type="button" onClick={() => setInteira(true)} className="text-sm text-cinza hover:text-pergaminho">Ler tudo</button>}
          </div>
        )}
        {p.fontes.length > 0 && (
          <p className="mt-1.5 text-sm leading-relaxed text-cinza">
            {p.fontes.length === 1 ? "Fonte: " : "Fontes: "}
            {p.fontes.map((f, i) => <span key={f.url}>{i > 0 && ", "}<a href={f.url} target="_blank" rel="noopener noreferrer nofollow" title={f.titulo} className="text-pergaminho underline decoration-bronze/60 underline-offset-4 hover:text-ouro">{f.veiculo}</a></span>)}
          </p>
        )}
        {p.ocorrido_em && <p className="mt-1 text-xs text-cinza">Aconteceu em {quando(p.ocorrido_em)}</p>}
        {comentarios && p.caderno && (
          <dl className="mt-4 space-y-3">
            {Object.entries(p.caderno).map(([k, v]) => (
              <div key={k}>
                <dt className="font-titulo text-[0.95rem] text-ouro">{ROTULOS_CADERNO[k] ?? k}</dt>
                <dd className="font-leitura text-lg whitespace-pre-line wrap-anywhere text-pergaminho/95">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {conversa === "fechada" && quantos > 0 && (
          <button type="button" onClick={() => setConversa("aberta")} className="mt-1 py-1 text-sm text-cinza hover:text-pergaminho">{quantos === 1 ? "Ver 1 comentário" : `Ver os ${quantos} comentários`}</button>
        )}
        {conversa !== "fechada" && <Comentarios postId={p.id} iniciais={comentarios} donoDoPost={p.meu} aoMudar={setQuantos} focar={conversa === "escrever"} />}
      </div>
    </article>
  );
}
