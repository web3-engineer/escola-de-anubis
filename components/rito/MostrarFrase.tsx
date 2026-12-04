"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Botao } from "@/components/ui/Botao";

/** A frase de recuperação, mostrada uma vez: seis palavras numeradas, cópia e a confirmação de que foi anotada. */
export function MostrarFrase({ frase, seguir }: { frase: string; seguir?: { href: string | (() => Promise<string>); rotulo?: string } }) {
  const router = useRouter();
  const [anotei, setAnotei] = useState(false);
  const [copiada, setCopiada] = useState(false);
  const [indo, setIndo] = useState(false);
  const palavras = frase.split(/\s+/).filter(Boolean);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(frase);
      setCopiada(true);
    } catch {
      setCopiada(false);
    }
  }

  async function ir() {
    if (!seguir || indo) return;
    setIndo(true);
    // Se não der para descobrir o destino (rede caiu), a entrada manual resolve: codinome e senha já são conhecidos.
    let href = "/rito/entrar";
    try {
      href = typeof seguir.href === "function" ? await seguir.href() : seguir.href;
    } catch {}
    router.replace(href);
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {palavras.map((p, i) => (
          <li key={i} className="flex items-baseline gap-2 border border-bronze/50 bg-sangue/15 px-3 py-2.5">
            <span className="text-sm text-cinza">{i + 1}</span>
            <span className="font-leitura text-xl text-ouro">{p}</span>
          </li>
        ))}
      </ol>
      <div className="text-center">
        <Botao type="button" variante="sutil" onClick={copiar}>
          {copiada ? "Copiada" : "Copiar"}
        </Botao>
      </div>
      <label className="flex items-start gap-3 font-leitura text-lg text-pergaminho/95">
        <input type="checkbox" checked={anotei} onChange={(e) => setAnotei(e.target.checked)} className="mt-1.5" />
        <span>Anotei em lugar seguro</span>
      </label>
      {seguir && (
        <div className="text-center">
          <Botao type="button" disabled={!anotei || indo} onClick={ir}>
            {seguir.rotulo ?? "Seguir"}
          </Botao>
        </div>
      )}
    </div>
  );
}
