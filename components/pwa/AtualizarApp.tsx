"use client";

import { useEffect, useState } from "react";
import { existeAtualizacao, servidorResponde, trocarWorker } from "@/lib/pwa/atualizacao";

export function AtualizarApp({ versaoAtual }: { versaoAtual: string }) {
  const [disponivel, setDisponivel] = useState(false);
  useEffect(() => {
    let ativo = true;
    async function verificar() {
      if (!navigator.onLine || document.visibilityState !== "visible") return;
      if (await existeAtualizacao(versaoAtual) && ativo) setDisponivel(true);
    }
    const aoVoltar = () => { void verificar(); };
    void verificar();
    const intervalo = window.setInterval(aoVoltar, 60_000);
    window.addEventListener("online", aoVoltar);
    window.addEventListener("focus", aoVoltar);
    document.addEventListener("visibilitychange", aoVoltar);
    return () => { ativo = false; window.clearInterval(intervalo); window.removeEventListener("online", aoVoltar); window.removeEventListener("focus", aoVoltar); document.removeEventListener("visibilitychange", aoVoltar); };
  }, [versaoAtual]);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState("");
  async function atualizar() {
    setErro("");
    setAtualizando(true);
    if (!(await servidorResponde())) {
      setErro("A Escola não respondeu. Veja a sua conexão e toque de novo.");
      setAtualizando(false);
      return;
    }
    if ("serviceWorker" in navigator) await trocarWorker(() => navigator.serviceWorker.getRegistration());
    // Se o aparelho não obedecer ao recarregar, a pessoa não fica presa em "Atualizando…".
    window.setTimeout(() => {
      setErro("Feche o aplicativo por completo e abra de novo: ele já volta atualizado.");
      setAtualizando(false);
    }, 15_000);
    window.location.reload();
  }
  if (!disponivel) return null;
  return (
    <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-50 -translate-x-1/2 md:bottom-6">
      <div role="status" className="sr-only">Uma nova versão da Escola está disponível.</div>
      <button type="button" onClick={atualizar} disabled={atualizando} aria-label={atualizando ? "Atualizando aplicativo" : "Nova versão disponível. Atualizar aplicativo"} className="vidro flex h-9 items-center gap-2 rounded-full px-3 font-titulo text-xs text-ouro transition-colors hover:text-pergaminho disabled:opacity-60 md:h-10">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2"/></svg>
        <span>{atualizando ? "Atualizando…" : "Atualizar app"}</span>
        {!atualizando && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ouro" />}
      </button>
      {erro && <p role="alert" className="vidro absolute bottom-full left-1/2 mb-2 w-60 -translate-x-1/2 p-3 text-sm text-pergaminho">{erro}</p>}
    </div>
  );
}
