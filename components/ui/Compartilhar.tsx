"use client";

import { useEffect, useState } from "react";
import { IconeCompartilhar } from "@/components/biblioteca/icones";
import type { Convite } from "@/lib/compartilhar";
import { Botao } from "./Botao";

/** Abre a folha de compartilhar do aparelho; onde ela não existe, copia o link. */
export function Compartilhar({ caminho, titulo, texto, rotulo = "Compartilhar", className = "" }: Convite & { rotulo?: string; className?: string }) {
  const [estado, setEstado] = useState<"pronto" | "copiado" | "manual">("pronto");
  useEffect(() => {
    if (estado !== "copiado") return;
    const t = setTimeout(() => setEstado("pronto"), 2500);
    return () => clearTimeout(t);
  }, [estado]);

  async function mandar() {
    const url = `${location.origin}${caminho}`;
    if (typeof navigator.share === "function") {
      try {
        return await navigator.share({ title: titulo, text: texto, url });
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // a pessoa fechou a folha
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setEstado("copiado");
    } catch {
      setEstado("manual");
    }
  }

  return (
    <div className={className}>
      <Botao type="button" variante="sutil" onClick={mandar} className="min-h-12">
        <IconeCompartilhar tamanho={18} />
        <span aria-live="polite">{estado === "copiado" ? "Link copiado" : rotulo}</span>
      </Botao>
      {estado === "manual" && <p className="mt-2 text-sm break-all text-ouro select-all">{`${location.origin}${caminho}`}</p>}
    </div>
  );
}
