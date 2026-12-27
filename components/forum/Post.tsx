"use client";

import Link from "next/link";
import { useState } from "react";
import { ressoar } from "@/lib/forum/acoes";
import { INTERESSES, type Interesse } from "@/lib/forum/interesses";
import { enderecoTema } from "@/lib/forum/temas";
import { haQuanto } from "@/lib/forum/tempo";
import { TIPOS_POST, type Comentario, type PostVisto } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Som } from "@/components/midia/Som";
import { Avatar } from "./Avatar";
import { Comentarios } from "./Comentarios";
import { Galeria } from "./Galeria";
import { IconeComentario, IconeCoracao, IconeEnviar } from "./Icones";
import { MenuPost } from "./MenuPost";

const quando = (iso: string) => new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
const ROTULOS_CADERNO: Record<string, string> = { contexto: "Contexto", intencao: "Intenção", setSetting: "Set e setting", sentiu: "O que senti", deuErrado: "O que deu errado", integrou: "O que integrei", referencias: "Referências" };
const LONGA = 400;

/** Uma publicação com assunto, autora, conteúdo e conversa em primeiro plano. */
export function Post({ p, comentarios, aoApagar, temaAtual, seguindo = false }: { p: PostVisto; comentarios?: Comentario[]; aoApagar: () => void; temaAtual?: Interesse; seguindo?: boolean }) {
  const [ressoei, setRessoei] = useState(p.euRessoei);
  const [quantos, setQuantos] = useState(p.comentarios);
  const [conversa, setConversa] = useState<"fechada" | "aberta" | "escrever">(comentarios ? "aberta" : "fechada");
  const [inteira, setInteira] = useState(comentarios !== undefined);
  const [temas, setTemas] = useState<Interesse[]>(p.temas ?? []);
  const [aviso, setAviso] = useState("");
  const total = p.ressoa - Number(p.euRessoei) + Number(ressoei);
  const nome = p.autor.nome_exibicao;
  const quebra = p.texto.indexOf("\n");
  const titulo = p.tipo === "pergunta" && ((quebra > 0 && quebra <= 180) || (quebra < 0 && p.texto.length <= 180)) ? (quebra > 0 ? p.texto.slice(0, quebra) : p.texto) : "";
  const corpo = titulo ? p.texto.slice(titulo.length).trimStart() : p.texto;
  const dobrada = !inteira && (corpo.length > LONGA || corpo.split("\n").length > 8);
  const mudar = (ligar: boolean) => {
    if (ligar === ressoei) return;
    setRessoei(ligar);
    void chamarServidor(() => ressoar(p.id, ligar)).then((r) => { if (!r.ok || !r.valor.ok) setRessoei(!ligar); });
  };
  const compartilhar = async () => {
    const url = `${location.origin}/forum/p/${p.id}`;
    try {
      if (navigator.share) await navigator.share({ title: `Publicação de ${nome} na Escola`, url });
      else { await navigator.clipboard.writeText(url); setAviso("Link copiado."); }
    } catch (e) { if (!(e instanceof DOMException && e.name === "AbortError")) setAviso("Não foi possível compartilhar agora."); }
  };

  return <article className="publicacao publicacao-editorial" aria-label={`Publicação de ${nome}`}>
    <div className="publicacao-cabecalho">
      <div className="flex min-w-0 items-start gap-3">
        <Link href={`/membro/${p.autor.id}`} aria-label={`Perfil de ${nome}`} className="shrink-0"><Avatar nome={nome} url={p.autor.avatar_url} tamanho={42} /></Link>
        <div className="min-w-0 flex-1">
          <Link href={`/membro/${p.autor.id}`} className="block w-fit max-w-full truncate font-titulo text-[1rem] leading-tight text-pergaminho hover:text-ouro">{nome}</Link>
          {p.autor.bio?.trim() && <p className="mt-0.5 line-clamp-2 text-[0.82rem] leading-snug text-cinza">{p.autor.bio}</p>}
          <p className="mt-1 text-xs text-cinza"><Link href={`/forum/p/${p.id}`} className="hover:text-pergaminho"><time dateTime={p.criado_em} suppressHydrationWarning title={quando(p.criado_em)}>{haQuanto(p.criado_em)}</time></Link>{p.local_texto && <span> · {p.local_texto}</span>}</p>
        </div>
        <MenuPost postId={p.id} meu={p.meu} temas={temas} aoAlterarTemas={(lista) => { setTemas(lista); if (temaAtual && !lista.includes(temaAtual)) aoApagar(); }} aoApagar={aoApagar} />
      </div>
      {(p.tipo !== "momento" || temas.length > 0) && <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Assuntos da publicação">
        {p.tipo !== "momento" && <span className="publicacao-tipo">{TIPOS_POST[p.tipo]}</span>}
        {temas.map((t) => p.espaco === "forum" ? <Link key={t} href={enderecoTema(t, seguindo)} className="publicacao-tema">{INTERESSES[t]}</Link> : <span key={t} className="publicacao-tema">{INTERESSES[t]}</span>)}
      </div>}
    </div>

    {p.texto && <div className="publicacao-texto">
      {titulo && <p className="font-sans text-[1.12rem] font-bold leading-snug whitespace-pre-line wrap-anywhere text-pergaminho">{titulo}</p>}
      {corpo && <p className={`font-leitura text-[1.16rem] leading-relaxed whitespace-pre-line wrap-anywhere text-pergaminho ${titulo ? "mt-2" : ""} ${dobrada ? "line-clamp-6" : ""}`}>{corpo}</p>}
      {dobrada && <button type="button" onClick={() => setInteira(true)} className="mt-1.5 text-sm text-ouro hover:underline">Ler mais</button>}
    </div>}
    {p.pecas.length > 0 && <Galeria pecas={p.pecas} autor={nome} aoTocarDuas={() => mudar(true)} />}
    {p.audio && <div className="px-5 pb-3"><Som audio={p.audio} autor={nome} /></div>}
    {(p.fontes.length > 0 || p.ocorrido_em || (comentarios && p.caderno)) && <div className="px-5 pb-3">
      {p.fontes.length > 0 && <p className="text-sm leading-relaxed text-cinza">{p.fontes.length === 1 ? "Fonte: " : "Fontes: "}{p.fontes.map((f, i) => <span key={f.url}>{i > 0 && ", "}<a href={f.url} target="_blank" rel="noopener noreferrer nofollow" title={f.titulo} className="text-pergaminho underline decoration-bronze/60 underline-offset-4 hover:text-ouro">{f.veiculo}</a></span>)}</p>}
      {p.ocorrido_em && <p className="mt-1 text-xs text-cinza">Aconteceu em {quando(p.ocorrido_em)}</p>}
      {comentarios && p.caderno && <dl className="mt-4 space-y-3">{Object.entries(p.caderno).map(([k, v]) => <div key={k}><dt className="font-titulo text-[0.95rem] text-ouro">{ROTULOS_CADERNO[k] ?? k}</dt><dd className="font-leitura text-lg whitespace-pre-line wrap-anywhere text-pergaminho/95">{v}</dd></div>)}</dl>}
    </div>}
    <div className="publicacao-rodape">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1" role="group" aria-label="Ações da publicação">
        <button type="button" aria-pressed={ressoei} onClick={() => mudar(!ressoei)} className="publicacao-acao" data-ativa={ressoei}><IconeCoracao cheio={ressoei} /><span>{ressoei ? "Ressoou" : "Ressoar"}{total > 0 ? ` · ${total}` : ""}</span></button>
        <button type="button" aria-expanded={conversa !== "fechada"} onClick={() => setConversa(conversa === "fechada" ? "escrever" : comentarios ? "aberta" : "fechada")} className="publicacao-acao"><IconeComentario /><span>{quantos > 0 ? `${quantos} ${quantos === 1 ? "comentário" : "comentários"}` : "Comentar"}</span></button>
        <button type="button" onClick={() => void compartilhar()} className="publicacao-acao ml-auto"><IconeEnviar /><span className="max-[420px]:sr-only">Compartilhar</span></button>
      </div>
      {aviso && <p role="status" className="mt-1 text-sm text-cinza">{aviso}</p>}
      {conversa !== "fechada" && <div className="mt-3"><Comentarios postId={p.id} iniciais={comentarios} donoDoPost={p.meu} aoMudar={setQuantos} focar={conversa === "escrever"} /></div>}
    </div>
  </article>;
}
