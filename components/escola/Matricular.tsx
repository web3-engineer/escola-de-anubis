"use client";
import { useActionState, useEffect, useRef } from "react";
import { matricular } from "@/lib/escola/acoes";

export function Matricular({ sala }: { sala: string }) {
  const [estado, acao, pendente] = useActionState(matricular, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.sucesso) form.current?.reset(); }, [estado]);
  return <details className="mt-4 rounded-xl border border-bronze/30 p-4">
    <summary className="cursor-pointer font-titulo text-ouro">Adicionar aluno</summary>
    <form ref={form} action={acao} className="mt-3 flex flex-wrap gap-2">
      <input type="hidden" name="sala" value={sala} />
      <label htmlFor={`aluno-${sala}`} className="sr-only">Codinome do aluno</label>
      <input id={`aluno-${sala}`} name="codinome" required maxLength={100} placeholder="Codinome do aluno" className="min-w-40 flex-1 rounded-lg border border-bronze/40 bg-noite/70 p-2 text-pergaminho" />
      <button disabled={pendente} className="rounded-lg border border-ouro/60 px-4 py-2 text-ouro disabled:opacity-50">{pendente ? "Adicionando…" : "Adicionar"}</button>
      {estado.erro && <p role="alert" className="w-full text-sm text-[#ffb3a3]">{estado.erro}</p>}
      {estado.sucesso && <p role="status" className="w-full text-sm text-ouro">Aluno adicionado à turma.</p>}
    </form>
  </details>;
}
