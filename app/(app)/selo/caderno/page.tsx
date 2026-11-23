import Link from "next/link";
import { AbrirNoCaderno } from "@/components/caderno/AbrirNoCaderno";
import { dataDaPagina } from "@/components/caderno/NotasSobreIsto";
import { todasAsPaginas } from "@/lib/caderno/consultas";
import { previaDaPagina } from "@/lib/caderno/previa";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meu caderno" };

export default async function MeuCaderno() {
  const s = await exigirMembro();
  const paginas = await todasAsPaginas(s.supabase, s.user.id);
  return (
    <div className="space-y-8">
      <header>
        <p className="text-sm">
          <Link href="/selo" className="text-cinza hover:text-pergaminho">← Meu Selo</Link>
        </p>
        <h1 className="mt-2 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Meu caderno</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/95 italic">Só você lê estas páginas.</p>
      </header>
      {paginas.length === 0 ? (
        <p className="font-leitura text-lg text-cinza italic">Seu caderno está em branco. Toque no lápis, no alto da tela, para começar.</p>
      ) : (
        <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
          {paginas.map((p) => (
            <li key={p.id}>
              <AbrirNoCaderno id={p.id} className="py-3 hover:bg-carvao/60">
                <span className="block font-titulo text-[0.75rem] tracking-[0.18em] text-bronze uppercase">
                  {dataDaPagina(p.criado_em)}
                  {p.contexto ? ` · ${p.contexto.titulo}` : ""}
                </span>
                <span className="line-clamp-2 block font-leitura text-lg wrap-anywhere text-pergaminho/95">{previaDaPagina(p.texto)}</span>
              </AbrirNoCaderno>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
