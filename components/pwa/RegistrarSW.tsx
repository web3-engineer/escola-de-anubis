"use client";

import { useEffect } from "react";

/** Registra o service worker (com update a cada carga). O convite para instalar fica no fim do rito e no sino. */
export function RegistrarSW() {
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => {});
  }, []);
  return null;
}

/** Limpa o cache do SW (dados do Selo) ao sair da conta. */
export function limparCacheLocal() {
  navigator.serviceWorker?.controller?.postMessage("limpar");
}
