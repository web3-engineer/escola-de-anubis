import { Entrada } from "@/components/ui/Campo";

export function Busca({ q = "" }: { q?: string }) {
  return (
    <form action="/biblioteca" role="search" className="flex items-end gap-3">
      <label htmlFor="busca" className="sr-only">Buscar na Biblioteca</label>
      <Entrada id="busca" name="q" type="search" defaultValue={q} placeholder="Buscar: vontade, Thoth, nigredo…" />
      <button type="submit" className="border border-bronze/50 px-4 py-2 font-titulo text-sm tracking-[0.1em] text-pergaminho/95 hover:border-ouro/70 hover:text-ouro">
        Buscar
      </button>
    </form>
  );
}
