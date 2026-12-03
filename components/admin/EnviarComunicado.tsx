"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enviarComunicado } from "@/lib/admin/comunicados";

export function EnviarComunicado() {
  const router = useRouter();
  const [titulo, setTitulo] = useState("");
  const [corpo, setCorpo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [pendente, iniciar] = useTransition();
  const tentativa = useRef<{ id: string; conteudo: string } | null>(null);
  function enviar(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!window.confirm("Enviar este comunicado para todas as contas não suspensas?")) return;
    const conteudo = JSON.stringify([titulo.trim(), corpo.trim()]);
    if (!tentativa.current || tentativa.current.conteudo !== conteudo) tentativa.current = { id: crypto.randomUUID(), conteudo };
    const chave = tentativa.current.id;
    iniciar(async () => {
      try {
        const resultado = await enviarComunicado({ id: chave, titulo, corpo });
        if (!resultado.ok) { setMensagem(resultado.erro ?? "Não foi possível enviar."); return; }
        setMensagem(`Comunicado entregue à caixa de avisos de ${resultado.total} conta(s).`);
        setTitulo(""); setCorpo(""); tentativa.current = null; router.refresh();
      } catch { setMensagem("Não foi possível confirmar o envio. Tente novamente sem alterar a mensagem."); }
    });
  }
  const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";
  return <form onSubmit={enviar} className="vidro space-y-4 p-5">
    <p className="font-leitura text-lg text-pergaminho/90">A mensagem aparecerá no sino e na caixa de avisos das contas não suspensas. Este envio não dispara notificações no aparelho.</p>
    <label className="block text-sm text-ouro">Título<input className={campo} value={titulo} onChange={(e) => setTitulo(e.target.value)} required maxLength={120} disabled={pendente} /></label>
    <label className="block text-sm text-ouro">Mensagem<textarea className={campo} value={corpo} onChange={(e) => setCorpo(e.target.value)} required maxLength={1000} rows={5} disabled={pendente} /></label>
    <button type="submit" disabled={pendente} className="rounded-lg border border-ouro/60 px-5 py-3 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50">{pendente ? "Enviando…" : "Enviar para todos"}</button>
    {mensagem && <p role="status" className="text-sm text-pergaminho">{mensagem}</p>}
  </form>;
}
