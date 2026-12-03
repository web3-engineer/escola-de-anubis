import { Entrada } from "@/components/ui/Campo";
import { TIPO_NA_URL, type FiltrosBusca } from "@/lib/biblioteca/filtros";

export function Busca({ q = "", filtros = {} }: { q?: string; filtros?: FiltrosBusca }) {
  return (
    <form action="/biblioteca" role="search" className="flex items-end gap-3">
      <label htmlFor="busca" className="sr-only">Buscar na Biblioteca</label>
      <Entrada id="busca" name="q" type="search" defaultValue={q} placeholder="Buscar: vontade, Thoth, nigredo…" />
      {filtros.tipo && <input type="hidden" name="tipo" value={TIPO_NA_URL[filtros.tipo]} />}
      {filtros.natureza && <input type="hidden" name="natureza" value={filtros.natureza} />}
      {filtros.tradicao && <input type="hidden" name="tradicao" value={filtros.tradicao} />}
      {filtros.estante && <input type="hidden" name="estante" value={filtros.estante} />}
      <button type="submit" className="border border-bronze/50 px-4 py-2 font-titulo text-sm tracking-[0.1em] text-pergaminho/95 hover:border-ouro/70 hover:text-ouro">
        Buscar
      </button>
    </form>
  );
}
