import { ESTANTES } from "@/lib/biblioteca/estantes";

/** Em que prateleira da Biblioteca o livro fica. */
export function EscolherEstante({ valor, aoMudar, name }: { valor?: string; aoMudar?: (slug: string) => void; name?: string }) {
  return (
    <label className="block text-left text-sm text-ouro">
      Estante da Biblioteca
      <select name={name} {...(aoMudar ? { value: valor, onChange: (e) => aoMudar(e.target.value) } : { defaultValue: valor })} className="mt-1 block w-full border border-bronze/50 bg-noite px-3 py-3 text-base text-pergaminho">
        {ESTANTES.map((e) => <option key={e.slug} value={e.slug}>{e.nome}</option>)}
      </select>
    </label>
  );
}
