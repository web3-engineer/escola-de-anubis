"use client";

import { useState } from "react";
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

export function AtualizarApp() {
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
  return (
    <div>
      <Botao type="button" variante="sutil" onClick={atualizar} disabled={atualizando}>
        {atualizando ? "Atualizando…" : "Atualizar aplicativo"}
      </Botao>
      {erro && <p role="status" className="mt-2 text-sm text-cinza">{erro}</p>}
    </div>
  );
}
