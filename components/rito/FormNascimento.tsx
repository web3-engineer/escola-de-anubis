"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { salvarNascimento, type EstadoForm } from "@/app/rito/acoes";
import { Botao } from "@/components/ui/Botao";
import { Ajuda, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { Painel } from "@/components/ui/Painel";
import type { Cidade } from "@/lib/geo/buscarCidade";
import { Tracos } from "@/components/rito/Tracos";

type CidadeEscolhida = { rotulo: string; lat: number; lon: number; fuso: string };
export type Inicial = { nome: string; data?: string; hora?: string | null; cidade?: CidadeEscolhida };

const rotuloDe = (c: Cidade) => [c.nome, c.regiao, c.pais].filter(Boolean).join(", ");

export function FormNascimento({ inicial }: { inicial: Inicial }) {
  const [estado, agir, enviando] = useActionState<EstadoForm, FormData>(salvarNascimento, {});
  const [semHora, setSemHora] = useState(inicial.data !== undefined && inicial.hora === null);
  const [cidade, setCidade] = useState<CidadeEscolhida | null>(inicial.cidade ?? null);
  const [busca, setBusca] = useState(inicial.cidade?.rotulo ?? "");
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
    setCidade({ rotulo, lat: c.lat, lon: c.lon, fuso: c.fusoIana });
    setBusca(rotulo);
  }

  return (
    <Tracos figura="flor">
      <Painel>
        <form action={agir} className="space-y-7">
          <div>
            <Rotulo htmlFor="nome">Como quer ser chamado na Escola</Rotulo>
            <Entrada id="nome" name="nome" required maxLength={60} defaultValue={estado.valores?.nome ?? inicial.nome} autoComplete="nickname" />
          </div>

          <div className="grid gap-7 sm:grid-cols-2">
            <div>
              <Rotulo htmlFor="data">Data de nascimento</Rotulo>
              <Entrada id="data" name="data" type="date" required min="1900-01-01" defaultValue={estado.valores?.data ?? inicial.data} />
            </div>
            <div>
              <Rotulo htmlFor="hora">Hora</Rotulo>
              <Entrada id="hora" name="hora" type="time" required={!semHora} disabled={semHora} defaultValue={estado.valores?.hora ?? inicial.hora ?? undefined} />
              <label className="mt-2 flex items-center gap-2 text-[0.95rem] text-pergaminho/95">
                <input type="checkbox" name="semHora" checked={semHora} onChange={(e) => setSemHora(e.target.checked)} className="accent-[var(--color-brasa)]" />
                Não sei a hora
              </label>
            </div>
          </div>
          {semHora && (
            <Ajuda>Sem a hora, o Selo sai sem Ascendente, sem casas e sem Raio da Alma. Você pode completar depois no seu perfil.</Ajuda>
          )}

          <div className="relative">
            <Rotulo htmlFor="cidade-busca">Cidade onde nasceu</Rotulo>
            <Entrada
              id="cidade-busca"
              className="scroll-mt-[calc(1rem+env(safe-area-inset-top))]"
              role="combobox"
              aria-expanded={visiveis.length > 0}
              aria-controls={lista}
              aria-autocomplete="list"
              autoComplete="off"
              value={busca}
              onChange={(e) => {
                setBusca(e.target.value);
                setCidade(null);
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
            <input type="hidden" name="cidade" value={cidade?.rotulo ?? ""} />
            <input type="hidden" name="lat" value={cidade?.lat ?? ""} />
            <input type="hidden" name="lon" value={cidade?.lon ?? ""} />
            <input type="hidden" name="fuso" value={cidade?.fuso ?? ""} />
          </div>

          <Erro>{estado.erro}</Erro>
          <div className="text-center">
            <Botao type="submit" disabled={enviando || !cidade}>
              {enviando ? "Desenhando o céu…" : "Continuar"}
            </Botao>
          </div>
        </form>
      </Painel>
    </Tracos>
  );
}
