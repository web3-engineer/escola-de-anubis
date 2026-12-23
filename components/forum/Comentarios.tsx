"use client";

import Link from "next/link";
import { useEffect, useId, useState, useTransition } from "react";
import { apagarComentario, comentar, lerComentarios } from "@/lib/forum/acoes";
import { haQuanto } from "@/lib/forum/tempo";
import type { Comentario } from "@/lib/forum/tipos";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Avatar } from "./Avatar";
import { Denunciar } from "./Denunciar";

type Props = { postId: string; /** Sem lista, ela é buscada ao abrir. */ iniciais?: Comentario[]; donoDoPost: boolean; aoMudar?: (quantos: number) => void; focar?: boolean };

/** A conversa de uma publicação, no lugar: lê, responde e apaga sem sair do feed. */
export function Comentarios({ postId, iniciais, donoDoPost, aoMudar, focar = false }: Props) {
  const campo = useId();
  const [lista, setLista] = useState<Comentario[] | null>(iniciais ?? null);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();

  useEffect(() => {
    if (iniciais) return;
    let vivo = true;
    void chamarServidor(() => lerComentarios(postId)).then((r) => {
      if (!vivo) return;
      if (r.ok) setLista(r.valor);
      else setErro(r.erro);
    });
    return () => { vivo = false; };
  }, [postId, iniciais]);

  const guardar = (nova: Comentario[]) => {
    setLista(nova);
    aoMudar?.(nova.length);
  };
  function enviar() {
    if (!texto.trim() || enviando) return;
    setErro(undefined);
    iniciar(async () => {
      const r = await chamarServidor(() => comentar(postId, texto));
      if (!r.ok) return setErro(r.erro);
      if (r.valor.erro || !r.valor.comentario) return setErro(r.valor.erro ?? "Não consegui comentar.");
      guardar([...(lista ?? []), r.valor.comentario]);
      setTexto("");
    });
  }
  function apagar(id: string) {
    if (!confirm("Apagar este comentário?")) return;
    iniciar(async () => {
      const r = await chamarServidor(() => apagarComentario(id));
      if (!r.ok || r.valor.erro) return setErro(r.ok ? r.valor.erro : r.erro);
      guardar((lista ?? []).filter((c) => c.id !== id));
    });
  }

  return (
    <section aria-label="Comentários">
      {lista === null && !erro && <p className="py-2 text-sm text-cinza">Abrindo a conversa…</p>}
      {lista?.length === 0 && <p className="py-2 font-leitura text-lg text-cinza italic">Ninguém comentou ainda.</p>}
      {lista !== null && lista.length > 0 && (
        <ol className="space-y-3 py-2">
          {lista.map((c) => (
            <li key={c.id} className="flex gap-3">
              <Link href={`/membro/${c.autor.id}`} aria-label={`Perfil de ${c.autor.nome_exibicao}`} className="shrink-0"><Avatar nome={c.autor.nome_exibicao} url={c.autor.avatar_url} tamanho={32} /></Link>
              <div className="min-w-0 flex-1">
                <p className="font-leitura text-[1.08rem] leading-snug whitespace-pre-line wrap-anywhere text-pergaminho/95">
                  <Link href={`/membro/${c.autor.id}`} className="mr-1.5 font-titulo text-[0.92rem] text-pergaminho hover:text-ouro">{c.autor.nome_exibicao}</Link>
                  {c.texto}
                </p>
                <div className="flex flex-wrap items-start gap-x-4 text-xs text-cinza">
                  <time dateTime={c.criado_em} suppressHydrationWarning className="py-1.5">{haQuanto(c.criado_em)}</time>
                  {(c.meu || donoDoPost) && <button type="button" disabled={enviando} onClick={() => apagar(c.id)} className="py-1.5 hover:text-brasa">Apagar</button>}
                  {!c.meu && <Denunciar alvoTipo="comment" alvoId={c.id} />}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={(e) => { e.preventDefault(); enviar(); }} className="mt-1 flex items-end gap-3 border-t border-bronze/20 pt-2">
        <label htmlFor={campo} className="sr-only">Seu comentário</label>
        <textarea id={campo} autoFocus={focar} rows={1} value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={3000} placeholder="Comente com cuidado…" className="campo-cresce flex-1 bg-transparent py-2 font-leitura text-[1.1rem] text-pergaminho focus:outline-none" />
        <button type="submit" disabled={enviando || !texto.trim()} className="py-2.5 font-titulo text-sm text-ouro disabled:opacity-40">{enviando ? "Enviando…" : "Comentar"}</button>
      </form>
      {erro && <p role="alert" className="mt-1 text-sm text-[#e9a297]">{erro}</p>}
    </section>
  );
}
