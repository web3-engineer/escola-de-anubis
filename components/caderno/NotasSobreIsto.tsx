import { DateTime } from "luxon";
import { previaDaPagina } from "@/lib/caderno/previa";
import type { PaginaCaderno } from "@/lib/caderno/tipos";
import { AbrirNoCaderno } from "./AbrirNoCaderno";

export const dataDaPagina = (iso: string) => DateTime.fromISO(iso).setLocale("pt-BR").toFormat("d 'de' LLL 'de' yyyy");

/** As páginas do caderno do próprio membro sobre o que está na tela. Some quando não há nenhuma. */
export function NotasSobreIsto({ paginas }: { paginas: PaginaCaderno[] }) {
  if (paginas.length === 0) return null;
  return (
    <section className="mt-10 border-t border-bronze/30 pt-6">
      <h2 className="mb-3 font-titulo text-[0.85rem] tracking-[0.2em] text-brasa">SUAS NOTAS SOBRE ISTO</h2>
      <ul className="space-y-2">
        {paginas.map((p) => (
          <li key={p.id}>
            <AbrirNoCaderno id={p.id} className="border-l-2 border-bronze/40 py-1 pl-4 hover:border-ouro">
              <span className="block text-xs text-cinza">{dataDaPagina(p.criado_em)}{p.contexto ? ` · ${p.contexto.titulo}` : ""}</span>
              <span className="block font-leitura text-[1.05rem] wrap-anywhere text-pergaminho/95">{previaDaPagina(p.texto)}</span>
            </AbrirNoCaderno>
          </li>
        ))}
      </ul>
    </section>
  );
}
