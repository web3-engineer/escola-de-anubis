import Link from "next/link";
import type { EstanteSlug } from "@/lib/biblioteca/estantes";
import { TIPO_NA_URL, type FiltrosBusca } from "@/lib/biblioteca/filtros";
import { NATUREZAS } from "@/lib/biblioteca/natureza";
import { TRADICOES } from "@/lib/biblioteca/tradicoes";

type Chave = keyof FiltrosBusca;

/** Monta a URL alternando um filtro e preservando o termo e os outros filtros. Tradição (verbetes) e estante (livros) se excluem. */
function href(q: string, f: FiltrosBusca, chave: Chave, valor: string): string {
  const atual = chave === "tipo" && f.tipo ? TIPO_NA_URL[f.tipo] : f[chave];
  const p = new URLSearchParams();
  if (q.trim()) p.set("q", q.trim());
  if (f.tipo && chave !== "tipo") p.set("tipo", TIPO_NA_URL[f.tipo]);
  if (f.natureza && chave !== "natureza") p.set("natureza", f.natureza);
  if (f.tradicao && chave !== "tradicao" && chave !== "estante") p.set("tradicao", f.tradicao);
  if (f.estante && chave !== "estante" && chave !== "tradicao") p.set("estante", f.estante);
  if (atual !== valor) p.set(chave, valor);
  const s = p.toString();
  return s ? `/biblioteca?${s}` : "/biblioteca";
}

function Linha({ nome, opcoes, ativo, q, f, chave }: { nome: string; opcoes: { valor: string; rotulo: string }[]; ativo?: string; q: string; f: FiltrosBusca; chave: Chave }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-4">
      <span className="w-20 shrink-0 font-titulo text-[0.7rem] tracking-[0.2em] text-bronze uppercase">{nome}</span>
      {opcoes.map((o) => (
        <Link
          key={o.valor}
          href={href(q, f, chave, o.valor)}
          aria-current={ativo === o.valor ? "true" : undefined}
          className={`py-1.5 text-sm underline-offset-4 hover:underline ${ativo === o.valor ? "text-ouro" : "text-cinza hover:text-pergaminho"}`}
        >
          {o.rotulo}
        </Link>
      ))}
    </div>
  );
}

/** Filtros por tipo, natureza, tradição e estante: links comuns (funcionam sem JS); tocar no ativo desliga. */
export function FiltrosBiblioteca({ q, filtros, estantes }: { q: string; filtros: FiltrosBusca; estantes: readonly { slug: EstanteSlug; nome: string }[] }) {
  return (
    <nav aria-label="Filtros da Biblioteca" className="mt-4 space-y-2">
      <Linha nome="Tipo" chave="tipo" q={q} f={filtros} ativo={filtros.tipo ? TIPO_NA_URL[filtros.tipo] : undefined}
        opcoes={[{ valor: "verbete", rotulo: "Verbetes" }, { valor: "livro", rotulo: "Livros" }, { valor: "trecho", rotulo: "Trechos de livro" }]} />
      <Linha nome="Natureza" chave="natureza" q={q} f={filtros} ativo={filtros.natureza}
        opcoes={NATUREZAS.map((n) => ({ valor: n.slug, rotulo: n.rotulo.charAt(0) + n.rotulo.slice(1).toLowerCase() }))} />
      <Linha nome="Tradição" chave="tradicao" q={q} f={filtros} ativo={filtros.tradicao}
        opcoes={TRADICOES.map((t) => ({ valor: t.slug, rotulo: t.nome }))} />
      <Linha nome="Estante" chave="estante" q={q} f={filtros} ativo={filtros.estante}
        opcoes={estantes.map((e) => ({ valor: e.slug, rotulo: e.nome }))} />
    </nav>
  );
}
