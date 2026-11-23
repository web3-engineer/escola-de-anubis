"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { comentar } from "@/lib/forum/acoes";
import type { Autor } from "@/lib/forum/tipos";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Erro } from "@/components/ui/Campo";
import { Denunciar } from "./Denunciar";

type Comentario = { id: string; autor: Autor; texto: string; criado_em: string; meu: boolean };

export function Comentarios({ postId, comentarios }: { postId: string; comentarios: Comentario[] }) {
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string>();
  const [enviando, iniciar] = useTransition();
  return (
    <section className="mt-8">
      <h2 className="mb-4 font-titulo text-[1.05rem] tracking-[0.05em] text-ouro">Comentários</h2>
      <ol className="space-y-4">
        {comentarios.map((c) => (
          <li key={c.id} className="border-l-2 border-bronze/40 pl-4">
            <p className="text-sm">
              <Link href={`/membro/${c.autor.id}`} className="font-titulo text-ouro hover:underline">{c.autor.nome_exibicao}</Link>
            </p>
            <p className="font-leitura text-lg whitespace-pre-line wrap-anywhere text-pergaminho/95">{c.texto}</p>
            {!c.meu && <Denunciar alvoTipo="comment" alvoId={c.id} />}
          </li>
        ))}
      </ol>
      <form
        className="mt-6"
        onSubmit={(e) => {
          e.preventDefault();
          setErro(undefined);
          iniciar(async () => {
            const r = await comentar(postId, texto);
            if (r.erro) setErro(r.erro);
            else setTexto("");
          });
        }}
      >
        <label htmlFor="comentario" className="sr-only">Seu comentário</label>
        <AreaTexto id="comentario" value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={3000} placeholder="Responda com cuidado." className="min-h-24" />
        <Erro>{erro}</Erro>
        <div className="mt-3 text-right">
          <Botao type="submit" variante="sutil" disabled={enviando || !texto.trim()}>{enviando ? "Enviando…" : "Comentar"}</Botao>
        </div>
      </form>
    </section>
  );
}
