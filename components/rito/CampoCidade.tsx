"use client";

import { useEffect, useId, useState } from "react";
import { Ajuda, Entrada, Rotulo } from "@/components/ui/Campo";
import type { Cidade } from "@/lib/geo/buscarCidade";

export type CidadeEscolhida = { rotulo: string; lat: number; lon: number; fuso: string };

const rotuloDe = (c: Cidade) => [c.nome, c.regiao, c.pais].filter(Boolean).join(", ");

/** Busca de cidade: só vale o que se escolhe na lista (dela vêm as coordenadas e o fuso do mapa). */
export function CampoCidade({ cidade, aoEscolher, aoDigitar }: { cidade: CidadeEscolhida | null; aoEscolher: (c: CidadeEscolhida | null) => void; aoDigitar?: (texto: string) => void }) {
  const [busca, setBusca] = useState(cidade?.rotulo ?? "");
  const [opcoes, setOpcoes] = useState<Cidade[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [erroBusca, setErroBusca] = useState<string>();
  const lista = useId();

  const consulta = busca.trim();
  const buscar = consulta.length >= 2 && !(cidade && busca === cidade.rotulo);
  const visiveis = buscar ? opcoes : [];
  const temOpcoes = visiveis.length > 0;

  // No celular, quando a lista aparece, sobe o campo para o topo: a lista cabe entre ele e o teclado.
  useEffect(() => {
    if (!temOpcoes || !window.matchMedia("(max-width: 767px)").matches) return;
    document.getElementById("cidade-busca")?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [temOpcoes]);

  useEffect(() => {
    if (!buscar) return;
    const q = consulta;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      setBuscando(true);
      try {
        const r = await fetch(`/api/cidades?q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const j = (await r.json()) as { cidades: Cidade[]; erro?: string };
        setOpcoes(j.cidades);
        setErroBusca(j.erro);
      } catch {
        if (!ctrl.signal.aborted) setErroBusca("A busca de cidades não respondeu. Tente de novo.");
      } finally {
        if (!ctrl.signal.aborted) setBuscando(false);
      }
    }, 300);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [buscar, consulta]);

  function escolher(c: Cidade) {
    const rotulo = rotuloDe(c);
    aoEscolher({ rotulo, lat: c.lat, lon: c.lon, fuso: c.fusoIana });
    setBusca(rotulo);
  }

  return (
    <div className="relative">
      <Rotulo htmlFor="cidade-busca">Cidade onde nasceu</Rotulo>
      <Entrada
        id="cidade-busca"
        data-foco
        className="scroll-mt-[calc(1rem+env(safe-area-inset-top))]"
        role="combobox"
        aria-expanded={visiveis.length > 0}
        aria-controls={lista}
        aria-autocomplete="list"
        autoComplete="off"
        value={busca}
        onChange={(e) => {
          setBusca(e.target.value);
          aoDigitar?.(e.target.value);
          aoEscolher(null);
        }}
        placeholder="Comece a digitar…"
      />
      {buscar && buscando && <Ajuda>Procurando…</Ajuda>}
      {erroBusca && <Ajuda>{erroBusca}</Ajuda>}
      {visiveis.length > 0 && (
        <ul id={lista} role="listbox" className="absolute z-20 mt-1 max-h-[min(16rem,35dvh)] w-full overflow-auto overscroll-contain border border-bronze/50 bg-noite">
          {visiveis.map((c) => (
            <li key={`${c.lat},${c.lon}`} role="option" aria-selected={false}>
              <button type="button" onClick={() => escolher(c)} className="w-full px-3 py-2.5 text-left hover:bg-sangue/40 focus:bg-sangue/40">
                <span className="text-pergaminho">{c.nome}</span>
                <span className="text-cinza">{[c.regiao, c.pais].filter(Boolean).map((x) => `, ${x}`).join("")}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {/* No celular: espaço para a página rolar até a lista ficar acima do teclado. */}
      {temOpcoes && <div aria-hidden className="h-[60dvh] md:hidden" />}
    </div>
  );
}
