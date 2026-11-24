"use client";

import { useEffect, useState } from "react";
import { existeAtualizacao } from "@/lib/pwa/atualizacao";
import { Botao } from "@/components/ui/Botao";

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
    <div role="status" className="vidro fixed inset-x-4 bottom-[calc(6rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-lg flex-wrap items-center gap-3 p-4 md:bottom-6">
      <p className="flex-1 font-leitura text-lg text-pergaminho">Uma nova versão da Escola está disponível.</p>
      <Botao type="button" variante="sutil" onClick={atualizar} disabled={atualizando}>
        {atualizando ? "Atualizando…" : "Atualizar aplicativo"}
      </Botao>
      {erro && <p className="w-full text-sm text-cinza">{erro}</p>}
    </div>
  );
}
