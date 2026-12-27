"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { alterarTemas, apagarPost } from "@/lib/forum/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { lerTemas } from "@/lib/forum/temas";
import type { Interesse } from "@/lib/forum/interesses";
import { SeletorTemas } from "./SeletorTemas";
import { Denunciar } from "./Denunciar";
import { IconePontos } from "./Icones";

/** Os três pontos da publicação: apagar a minha, denunciar a dos outros. */
export function MenuPost({ postId, meu, temas, aoAlterarTemas, aoApagar }: { postId: string; meu: boolean; temas: Interesse[]; aoAlterarTemas: (temas: Interesse[]) => void; aoApagar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string>();
  const [editandoTemas, setEditandoTemas] = useState(false);
  const [apagando, iniciar] = useTransition();
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => { if (!caixa.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setAberto(false); };
    document.addEventListener("pointerdown", fora);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", fora);
      document.removeEventListener("keydown", esc);
    };
  }, [aberto]);
  return (
    <div ref={caixa} className="relative ml-auto shrink-0">
      <button type="button" aria-label="Opções da publicação" aria-expanded={aberto} onClick={() => setAberto(!aberto)} className="-mr-2 flex h-10 w-10 items-center justify-center text-cinza hover:text-pergaminho"><IconePontos /></button>
      {aberto && (
        <div className="absolute top-10 right-0 z-30 max-h-[min(70vh,28rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-bronze/40 bg-noite p-3 shadow-2xl">
          {meu ? (
            <>
            {editandoTemas ? <form onSubmit={(e) => {
              e.preventDefault();
              let lista: Interesse[] | null = null;
              try { lista = lerTemas(JSON.parse(String(new FormData(e.currentTarget).get("temas") ?? "[]"))); } catch { /* formulário inválido */ }
              if (!lista) return setErro("Confira os temas escolhidos.");
              const escolhidos = lista;
              iniciar(async () => {
                const r = await chamarServidor(() => alterarTemas(postId, escolhidos));
                if (!r.ok || r.valor.erro) return setErro(r.ok ? r.valor.erro : r.erro);
                aoAlterarTemas(escolhidos); setEditandoTemas(false); setAberto(false); setErro(undefined);
              });
            }}><SeletorTemas inicial={temas} /><div className="mt-3 flex gap-4"><button type="submit" disabled={apagando} className="text-sm text-ouro">{apagando ? "Salvando…" : "Salvar temas"}</button><button type="button" onClick={() => setEditandoTemas(false)} className="text-sm text-cinza">Cancelar</button></div></form> : <button type="button" onClick={() => { setEditandoTemas(true); setErro(undefined); }} className="mb-2 w-full py-1.5 text-left text-pergaminho hover:text-ouro">Editar temas</button>}
            {!editandoTemas && <button
              type="button"
              disabled={apagando}
              onClick={() => {
                if (!confirm("Apagar esta publicação? As fotos, os vídeos, o áudio e os comentários vão junto.")) return;
                iniciar(async () => {
                  const r = await chamarServidor(() => apagarPost(postId));
                  if (!r.ok || r.valor.erro) return setErro(r.ok ? r.valor.erro : r.erro);
                  setAberto(false);
                  aoApagar();
                });
              }}
              className="w-full py-1.5 text-left text-brasa"
            >
              {apagando ? "Apagando…" : "Apagar publicação"}
            </button>}
            </>
          ) : (
            <Denunciar alvoTipo="post" alvoId={postId} aberto />
          )}
          {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
        </div>
      )}
    </div>
  );
}
