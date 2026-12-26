"use client";
import { useActionState, useEffect, useRef } from "react";
import { publicar, responder } from "@/lib/escola/acoes";

export function Escrever({ id, resposta = false }: { id: string; resposta?: boolean }) {
  const [estado, acao, pendente] = useActionState(resposta ? responder : publicar, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.sucesso) form.current?.reset(); }, [estado]);
  return <form ref={form} action={acao} className="mt-4 space-y-2">
    <input type="hidden" name={resposta ? "post" : "sala"} value={id} />
    <label className="sr-only" htmlFor={`texto-${id}`}>{resposta ? "Sua resposta" : "Sua publicação"}</label>
    <textarea id={`texto-${id}`} name="texto" required maxLength={resposta ? 2000 : 8000} rows={resposta ? 2 : 4} placeholder={resposta ? "Escreva uma resposta…" : "Compartilhe uma mensagem com sua turma…"} className="w-full resize-y rounded-xl border border-bronze/40 bg-noite/70 p-3 text-pergaminho placeholder:text-cinza focus:border-ouro focus:outline-none" />
    {estado.erro && <p role="alert" className="text-sm text-[#ffb3a3]">{estado.erro}</p>}
    {estado.sucesso && <p role="status" className="text-sm text-ouro">{resposta ? "Resposta enviada." : "Publicação enviada."}</p>}
    <button disabled={pendente} className="rounded-full border border-ouro/60 px-5 py-2 text-sm text-ouro hover:bg-ouro/10 disabled:opacity-50">{pendente ? "Enviando…" : resposta ? "Responder" : "Publicar para a turma"}</button>
  </form>;
}
