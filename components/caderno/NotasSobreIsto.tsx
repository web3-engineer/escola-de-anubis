import type { PaginaCaderno } from "@/lib/caderno/tipos";
import { NotaDobrada } from "./NotaDobrada";

/** O que a própria pessoa anotou sobre o que está na tela. Uma nota só já vem aberta; some quando não há nenhuma. */
export function NotasSobreIsto({ paginas }: { paginas: PaginaCaderno[] }) {
  if (paginas.length === 0) return null;
  return (
    <section className="mt-10 border-t border-bronze/30 pt-6">
      <h2 className="mb-2 font-titulo text-[1.15rem] text-ouro">Suas notas sobre isto</h2>
      <ul className="divide-y divide-bronze/20">
        {paginas.map((p) => <li key={p.id}><NotaDobrada nota={p} aberta={paginas.length === 1} /></li>)}
      </ul>
    </section>
  );
}
