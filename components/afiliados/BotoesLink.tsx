"use client";

import { useState, useSyncExternalStore } from "react";
import { gerarLinkAfiliado } from "@/lib/afiliados/links";

const nada = () => () => {};

/** Copiar e compartilhar o link do afiliado; o link é gerado no primeiro uso e guardado. */
export function BotoesLink({ produtoId, nome }: { produtoId: string; nome: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [estado, setEstado] = useState<"pronto" | "gerando" | "copiado" | "manual">("pronto");
  const [erro, setErro] = useState<string>();
  const podeCompartilhar = useSyncExternalStore(nada, () => typeof navigator.share === "function", () => false);

  async function obter(): Promise<string | null> {
    if (url) return url;
    setErro(undefined);
    setEstado("gerando");
    const r = await gerarLinkAfiliado(produtoId);
    if ("erro" in r) {
      setErro(r.erro);
      setEstado("pronto");
      return null;
    }
    setUrl(r.url);
    setEstado("pronto");
    return r.url;
  }

  async function copiar() {
    const u = await obter();
    if (!u) return;
    try {
      await navigator.clipboard.writeText(u);
      setEstado("copiado");
    } catch {
      // Navegador sem permissão para copiar: mostra o link para a pessoa copiar à mão.
      setEstado("manual");
    }
  }

  async function compartilhar() {
    const u = await obter();
    if (!u) return;
    try {
      await navigator.share({ text: `${nome} — recomendado por um membro da Escola de Anúbis.`, url: u });
    } catch {
      // A pessoa fechou a folha de compartilhar: nada a fazer.
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={copiar}
          disabled={estado === "gerando"}
          className="border border-ouro/70 bg-sangue/35 px-4 py-2 font-titulo text-[0.8rem] tracking-[0.1em] text-ouro transition-colors hover:bg-sangue/60 disabled:cursor-wait disabled:opacity-60"
        >
          {estado === "gerando" ? "Gerando…" : estado === "copiado" ? "Link copiado" : "Copiar link"}
        </button>
        {podeCompartilhar && (
          <button
            type="button"
            onClick={compartilhar}
            disabled={estado === "gerando"}
            className="border border-bronze/50 px-4 py-2 font-titulo text-[0.8rem] tracking-[0.1em] text-pergaminho/95 transition-colors hover:border-ouro/70 hover:text-ouro disabled:opacity-60"
          >
            Compartilhar
          </button>
        )}
      </div>
      {estado === "manual" && url && <p className="font-titulo text-sm tracking-[0.04em] break-all text-ouro select-all">{url}</p>}
      {erro && <p role="alert" className="border-l-2 border-brasa pl-3 text-[0.9rem] text-[#e9a297]">{erro}</p>}
    </div>
  );
}
