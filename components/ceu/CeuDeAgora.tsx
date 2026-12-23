"use client";

import { useEffect, useRef, useState } from "react";
import { FilmeDeAgora } from "@/components/ceu/FilmeDeAgora";
import { useMenosMovimento } from "@/components/rito/FiguraTracos";
import { lerCeuDeAgora } from "@/lib/ceu/acoes";
import type { CeuDeAgora as Dados } from "@/lib/ceu/agora";
import { ceuJaVisto, marcarCeuVisto } from "@/lib/ceu/visto";

/** Se o céu demora mais do que isto a chegar, a pessoa já está usando o app: fica para a próxima. */
const PACIENCIA = 6000;
/** Voltar ao app depois deste tempo conta como abri-lo de novo. */
const AUSENCIA = 10 * 60_000;

/** Ao abrir o app, uma vez de dia e uma vez de noite: o céu deste minuto, e a pessoa nele. */
export function CeuDeAgora() {
  const calmo = useMenosMovimento();
  const [dados, setDados] = useState<Dados | null>(null);
  const buscando = useRef(false);

  useEffect(() => {
    if (calmo) return;
    let vivo = true;
    let saiu = 0;
    async function talvez() {
      // Quem está escrevendo não é interrompido.
      const escrevendo = () => document.activeElement?.matches("input, textarea, select, [contenteditable=true]");
      if (buscando.current || document.hidden || ceuJaVisto() || escrevendo()) return;
      buscando.current = true;
      const inicio = Date.now();
      try {
        const [d] = await Promise.all([lerCeuDeAgora(Intl.DateTimeFormat().resolvedOptions().timeZone), import("@/lib/ceu/cena"), import("@/lib/ceu/viagem")]);
        if (!vivo || !d || Date.now() - inicio > PACIENCIA || ceuJaVisto() || escrevendo()) return;
        marcarCeuVisto(d.ate);
        setDados(d);
      } catch {
        // Sem rede não há céu hoje: o app segue.
      } finally {
        buscando.current = false;
      }
    }
    const aoVoltar = () => {
      if (document.hidden) saiu = Date.now();
      else if (saiu && Date.now() - saiu > AUSENCIA) void talvez();
    };
    void talvez();
    document.addEventListener("visibilitychange", aoVoltar);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", aoVoltar);
    };
  }, [calmo]);

  return dados && <FilmeDeAgora dados={dados} aoSair={() => setDados(null)} />;
}
