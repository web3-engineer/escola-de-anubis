"use client";

import { useEffect, useState } from "react";
import { existeAtualizacao } from "@/lib/pwa/atualizacao";

/** Aguarda o novo worker assumir antes de buscar novamente a página. */
async function aguardarWorker(worker: ServiceWorker) {
  if (worker.state === "activated") return;
  await new Promise<void>((resolve, reject) => {
    const timeout = window.setTimeout(() => terminar(new Error("A atualização demorou demais. Tente novamente.")), 15000);
    function terminar(erro?: Error) {
      window.clearTimeout(timeout);
      worker.removeEventListener("statechange", mudou);
      if (erro) reject(erro); else resolve();
    }
    function mudou() {
      if (worker.state === "activated") terminar();
      if (worker.state === "redundant") terminar(new Error("Não foi possível instalar a atualização."));
    }
    worker.addEventListener("statechange", mudou);
    mudou();
  });
}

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
    if (!navigator.onLine) { setErro("Conecte-se à internet para atualizar o aplicativo."); return; }
    setAtualizando(true);
    try {
      if ("serviceWorker" in navigator) {
        const registro = await navigator.serviceWorker.getRegistration();
        if (registro) {
          await registro.update();
          const novo = registro.installing || registro.waiting;
          if (novo) {
            if (registro.waiting) registro.waiting.postMessage("ativar");
            await aguardarWorker(novo);
          }
        }
      }
      window.location.reload();
    } catch {
      setErro("Não foi possível atualizar. Verifique sua conexão e tente novamente.");
      setAtualizando(false);
    }
  }
  if (!disponivel) return null;
  return (
    <div className="fixed top-[calc(.5rem+env(safe-area-inset-top))] left-[calc(3.5rem+env(safe-area-inset-left))] z-50 md:top-[calc(1rem+env(safe-area-inset-top))] md:right-[calc(7.5rem+env(safe-area-inset-right))] md:left-auto">
      <div role="status" className="sr-only">Uma nova versão da Escola está disponível.</div>
      <button type="button" onClick={atualizar} disabled={atualizando} aria-label={atualizando ? "Atualizando aplicativo" : "Nova versão disponível. Atualizar aplicativo"} className="vidro flex h-9 items-center gap-2 rounded-full px-3 font-titulo text-xs text-ouro transition-colors hover:text-pergaminho disabled:opacity-60 md:h-10">
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4"><path d="M20 7v5h-5"/><path d="M4 17v-5h5"/><path d="M5.6 9a7 7 0 0 1 11.5-2L20 12M4 12l2.9 5a7 7 0 0 0 11.5-2"/></svg>
        <span>{atualizando ? "Atualizando…" : "Atualizar app"}</span>
        {!atualizando && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-ouro" />}
      </button>
      {erro && <p role="alert" className="vidro mt-2 max-w-60 p-3 text-sm text-pergaminho">{erro}</p>}
    </div>
  );
}
