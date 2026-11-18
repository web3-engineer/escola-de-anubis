import Link from "next/link";
import { Busca } from "@/components/biblioteca/Busca";
import { listarObras, listarVerbetes } from "@/lib/biblioteca/carregar";
import { buscarBiblioteca } from "@/lib/biblioteca/buscar";
import { ESTANTES } from "@/lib/biblioteca/estantes";
import { TRADICOES } from "@/lib/biblioteca/tradicoes";

export const metadata = { title: "Biblioteca" };

export default async function Biblioteca({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const verbetes = listarVerbetes();
  const obras = listarObras();
  const resultados = q.trim() ? buscarBiblioteca(q, 20) : null;
  const porTradicao = (t: string) => verbetes.filter((v) => v.tradicao === t).length;

  return (
    <div className="space-y-10">
      <header>
        <h1 className="font-titulo text-[2rem] tracking-[0.04em] text-ouro">Biblioteca</h1>
        <p className="mt-1 font-leitura text-lg text-pergaminho/75 italic">Estudo sério: cada afirmação com autor, obra e página.</p>
        <div className="mt-6"><Busca q={q} /></div>
      </header>

      {resultados ? (
        <section aria-live="polite">
          <h2 className="mb-4 font-titulo text-[1.1rem] text-ouro">
            {resultados.length ? `${resultados.length} achado${resultados.length > 1 ? "s" : ""} para “${q}”` : `Nada encontrado para “${q}”.`}
          </h2>
          <ul className="space-y-3">
            {resultados.map((r) => (
              <li key={r.href}>
                <Link href={r.href} className="block border-l-2 border-bronze/40 py-1 pl-4 hover:border-ouro">
                  <span className="font-titulo text-[0.72rem] tracking-[0.2em] text-brasa">{r.tipo === "verbete" ? "VERBETE" : r.tipo === "livro" ? "LIVRO" : "TRECHO DE LIVRO"}</span>
                  <p className="font-titulo text-[1.05rem] text-ouro">{r.titulo}</p>
                  <p className="font-leitura text-[1.05rem] text-pergaminho/80">{r.trecho}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : (
        <>
          <section>
            <h2 className="mb-4 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Tradições</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {TRADICOES.map((t) => (
                <li key={t.slug}>
                  <Link href={`/biblioteca/${t.slug}`} className="flex h-full flex-col justify-between border border-bronze/30 bg-carvao/60 p-4 hover:border-ouro/60">
                    <span className="font-titulo text-[1rem] text-ouro">{t.nome}</span>
                    <span className="mt-2 text-sm text-cinza">{porTradicao(t.slug) || "em breve"}{porTradicao(t.slug) ? ` verbete${porTradicao(t.slug) > 1 ? "s" : ""}` : ""}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h2 className="mb-1 font-titulo text-[1.15rem] tracking-[0.05em] text-ouro">Livros</h2>
            <p className="mb-5 font-leitura text-lg text-pergaminho/70 italic">Obras raras em domínio público, traduzidas pela Escola. Leia em pergaminho ou ouça.</p>
            <div className="space-y-8">
              {ESTANTES.map((e) => {
                const livros = obras
                  .filter((o) => o.estante === e.slug)
                  .sort((a, b) => (a.serie ?? a.titulo).localeCompare(b.serie ?? b.titulo, "pt") || (a.ordem ?? 0) - (b.ordem ?? 0));
                if (livros.length === 0) return null;
                return (
                  <div key={e.slug}>
                    <h3 className="mb-3 font-titulo text-[0.8rem] tracking-[0.2em] text-brasa">{e.nome.toUpperCase()}</h3>
                    <ul className="grid gap-3 sm:grid-cols-2">
                      {livros.map((o) => (
                        <li key={o.obra}>
                          <Link href={`/biblioteca/textos/${o.obra}`} className="flex h-full flex-col border border-bronze/30 bg-carvao/60 p-4 hover:border-ouro/60">
                            {o.serie && <span className="font-titulo text-[0.68rem] tracking-[0.18em] text-bronze">{o.serie.toUpperCase()}{o.ordem ? ` · ${o.ordem}` : ""}</span>}
                            <span className="font-titulo text-[1.02rem] leading-snug text-ouro">{o.titulo}</span>
                            <span className="mt-1 text-sm text-cinza">{o.autor}, {o.ano}</span>
                            <span className="mt-2 line-clamp-3 font-leitura text-[1.02rem] leading-snug text-pergaminho/80">{o.resumo}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
