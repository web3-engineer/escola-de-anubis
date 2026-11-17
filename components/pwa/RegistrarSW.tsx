"use client";

import { useEffect, useState } from "react";

type EventoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

/** Registra o service worker (com update a cada carga) e oferece "Instalar a Escola" quando o navegador permite. */
export function RegistrarSW() {
  const [instalar, setInstalar] = useState<EventoInstalar | null>(null);
  useEffect(() => {
    if (!("serviceWorker" in navigator) || process.env.NODE_ENV !== "production") return;
    navigator.serviceWorker.register("/sw.js", { updateViaCache: "none" }).then((reg) => reg.update()).catch(() => {});
    const antes = (e: Event) => {
      e.preventDefault();
      setInstalar(e as EventoInstalar);
    };
    window.addEventListener("beforeinstallprompt", antes);
    return () => window.removeEventListener("beforeinstallprompt", antes);
  }, []);
  if (!instalar) return null;
  return (
    <div role="dialog" aria-label="Instalar a Escola" className="fixed inset-x-4 bottom-24 z-50 mx-auto flex max-w-md items-center gap-4 border border-ouro/50 bg-noite/95 p-4 backdrop-blur md:bottom-6">
      <p className="flex-1 font-leitura text-lg text-pergaminho">Instale a Escola no seu celular: abre em tela cheia e o Selo funciona sem internet.</p>
      <button type="button" onClick={async () => { await instalar.prompt(); setInstalar(null); }} className="border border-ouro/70 px-4 py-2 font-titulo text-sm text-ouro">Instalar</button>
      <button type="button" onClick={() => setInstalar(null)} aria-label="Agora não" className="text-cinza">×</button>
    </div>
  );
}

/** Limpa o cache do SW (dados do Selo) ao sair da conta. */
export function limparCacheLocal() {
  navigator.serviceWorker?.controller?.postMessage("limpar");
}
