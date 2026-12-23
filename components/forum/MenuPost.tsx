"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { apagarPost } from "@/lib/forum/acoes";
import { chamarServidor } from "@/lib/ritual/chamar";
import { Denunciar } from "./Denunciar";
import { IconePontos } from "./Icones";

/** Os três pontos da publicação: apagar a minha, denunciar a dos outros. */
export function MenuPost({ postId, meu, aoApagar }: { postId: string; meu: boolean; aoApagar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState<string>();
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
        <div className="absolute top-10 right-0 z-20 w-64 rounded-xl border border-bronze/40 bg-noite p-3 shadow-2xl">
          {meu ? (
            <button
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
            </button>
          ) : (
            <Denunciar alvoTipo="post" alvoId={postId} aberto />
          )}
          {erro && <p role="alert" className="text-sm text-[#e9a297]">{erro}</p>}
        </div>
      )}
    </div>
  );
}
