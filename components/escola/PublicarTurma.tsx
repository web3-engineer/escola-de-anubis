"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { publicar } from "@/lib/escola/acoes";
import { MAX_ARQUIVO, type TipoPublicacao } from "@/lib/escola/regras";

const opcoes: { tipo: TipoPublicacao; nome: string; dica: string }[] = [
  { tipo: "recado", nome: "Recado", dica: "Compartilhe um recado com a turma…" },
  { tipo: "anotacao", nome: "Anotação", dica: "Escreva suas anotações para a turma…" },
  { tipo: "arquivo", nome: "Arquivo", dica: "Escreva uma mensagem sobre o arquivo (opcional)…" },
];
export function PublicarTurma({ sala, podeTransmitir, live }: { sala: string; podeTransmitir: boolean; live?: string }) {
  const [tipo, setTipo] = useState<TipoPublicacao>("recado");
  const [erroArquivo, setErroArquivo] = useState("");
  const [estado, acao, pendente] = useActionState(publicar, {});
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => { if (estado.sucesso) form.current?.reset(); }, [estado]);
  return <section className="mt-5 rounded-2xl border border-bronze/35 bg-noite/50 p-4" aria-label="Compartilhar com a turma">
    <h3 className="font-titulo text-lg text-ouro">Compartilhar com a turma</h3>
    <div role="group" aria-label="Escolha o tipo de publicação" className="mt-3 flex flex-wrap gap-2">
      {opcoes.map((o) => <button key={o.tipo} type="button" aria-pressed={tipo === o.tipo} onClick={() => { setTipo(o.tipo); setErroArquivo(""); }} className={`rounded-full border px-4 py-2 text-sm ${tipo === o.tipo ? "border-ouro bg-ouro/15 text-ouro" : "border-bronze/40 text-pergaminho hover:border-ouro"}`}>{o.nome}</button>)}
      {live ? <Link href={`/live/${live}`} className="rounded-full border border-[#c45a4e] px-4 py-2 text-sm text-pergaminho">Entrar na aula ao vivo</Link> : podeTransmitir ? <Link href="/live/nova" className="rounded-full border border-[#c45a4e] px-4 py-2 text-sm text-pergaminho">Iniciar aula ao vivo</Link> : null}
      {podeTransmitir && <Link href={live ? `/live/${live}?lousa=1` : "/live/nova?lousa=1"} className="rounded-full border border-bronze/40 px-4 py-2 text-sm text-pergaminho hover:border-ouro">Lousa ao vivo</Link>}
    </div>
    {podeTransmitir && <p className="mt-2 text-xs text-cinza">A lousa abre ao entrar na aula; você escolhe quando começar a transmiti-la.</p>}
    <form ref={form} action={acao} className="mt-4 space-y-2">
      <input type="hidden" name="sala" value={sala} />
      <input type="hidden" name="tipo" value={tipo} />
      <label className="sr-only" htmlFor={`publicacao-${sala}`}>{opcoes.find((o) => o.tipo === tipo)?.nome}</label>
      <textarea id={`publicacao-${sala}`} name="texto" required={tipo !== "arquivo"} maxLength={8000} rows={tipo === "anotacao" ? 5 : 3} placeholder={opcoes.find((o) => o.tipo === tipo)?.dica} className="w-full resize-y rounded-xl border border-bronze/40 bg-noite/70 p-3 text-pergaminho placeholder:text-cinza focus:border-ouro focus:outline-none" />
      {tipo === "arquivo" && <div><label htmlFor={`arquivo-${sala}`} className="block text-sm text-pergaminho">Escolha um arquivo de até 10 MB</label><input id={`arquivo-${sala}`} name="arquivo" type="file" required onChange={(e) => setErroArquivo((e.target.files?.[0]?.size ?? 0) > MAX_ARQUIVO ? "O arquivo deve ter até 10 MB." : "")} className="mt-2 block w-full text-sm text-cinza file:mr-3 file:rounded-lg file:border file:border-bronze/50 file:bg-transparent file:px-3 file:py-2 file:text-pergaminho" /></div>}
      {(erroArquivo || estado.erro) && <p role="alert" className="text-sm text-[#ffb3a3]">{erroArquivo || estado.erro}</p>}
      {estado.sucesso && <p role="status" className="text-sm text-ouro">Compartilhado com a turma.</p>}
      <button disabled={pendente || !!erroArquivo} className="rounded-full border border-ouro/60 px-5 py-2 text-sm text-ouro hover:bg-ouro/10 disabled:opacity-50">{pendente ? "Publicando…" : "Publicar para a turma"}</button>
    </form>
  </section>;
}
