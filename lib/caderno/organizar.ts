import { rotuloAncora } from "@/lib/livros/tipos";
import type { ContextoPagina, PaginaCaderno } from "./tipos";

export const FILTROS = [
  { id: "tudo", nome: "Tudo" },
  { id: "livros", nome: "Livros" },
  { id: "cartas", nome: "Cartas" },
  { id: "soltas", nome: "Soltas" },
] as const;
export type Filtro = (typeof FILTROS)[number]["id"];
export type Grupo = { chave: string; nome: string; aqui: boolean; notas: PaginaCaderno[] };

const semAcento = (t: string) => t.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const familia = (c: ContextoPagina | null): Exclude<Filtro, "tudo"> => (!c ? "soltas" : c.tipo === "carta" ? "cartas" : "livros");

/** "O Caibalion · cap. 2" → "O Caibalion"; "Liber AL I:40" → "Liber AL". */
function nomeDoLivro(c: ContextoPagina): string {
  const t = c.titulo.split(" · cap. ")[0]!;
  const fim = c.ancora ? ` ${rotuloAncora(c.ancora)}` : "";
  return fim && t.endsWith(fim) ? t.slice(0, -fim.length) : t;
}
/** O lugar da nota dentro do grupo dela: "cap. 2", "I:40", o nome da carta ou do verbete. */
export function lugarDaNota(c: ContextoPagina | null): string {
  if (!c) return "";
  if (c.tipo === "carta" || c.tipo === "verbete") return c.titulo;
  return c.titulo.slice(nomeDoLivro(c).length).replace(/^ · /, "").trim();
}

function grupoDe(c: ContextoPagina | null): { chave: string; nome: string } {
  if (!c) return { chave: "soltas", nome: "Notas soltas" };
  if (c.tipo === "carta") return { chave: "cartas", nome: "Cartas do ritual" };
  if (c.tipo === "verbete") return { chave: "verbetes", nome: "Verbetes" };
  return { chave: `livro:${c.slug}`, nome: nomeDoLivro(c) };
}

/** Quais filtros têm o que mostrar. Com um só, não há o que filtrar. */
export function filtrosDe(notas: PaginaCaderno[]): Filtro[] {
  const ha = new Set(notas.map((n) => familia(n.contexto)));
  return ha.size < 2 ? [] : ["tudo", ...FILTROS.map((f) => f.id).filter((f) => f !== "tudo" && ha.has(f))];
}

/** As notas em grupos, por origem. Primeiro o que a pessoa está lendo agora; depois, o que foi escrito por último. */
export function organizarNotas(notas: PaginaCaderno[], p: { filtro?: Filtro; busca?: string; caminho?: string; endereco?: string | null; manter?: string } = {}): Grupo[] {
  const palavras = semAcento(p.busca ?? "").split(/\s+/).filter(Boolean);
  const grupos = new Map<string, Grupo>();
  for (const n of [...notas].sort((a, b) => b.criado_em.localeCompare(a.criado_em))) {
    const { chave, nome } = grupoDe(n.contexto);
    const onde = semAcento(`${n.texto} ${n.contexto?.titulo ?? ""} ${nome}`);
    // A nota aberta não some enquanto a pessoa escreve nela, mesmo que deixe de casar com a busca.
    if (n.id !== p.manter) {
      if (p.endereco && n.contexto?.href !== p.endereco) continue;
      if (p.filtro && p.filtro !== "tudo" && familia(n.contexto) !== p.filtro) continue;
      if (!palavras.every((w) => onde.includes(w))) continue;
    }
    const g = grupos.get(chave) ?? { chave, nome, aqui: false, notas: [] };
    if (p.caminho && chave.startsWith("livro:") && `${p.caminho}/`.startsWith(`/biblioteca/textos/${n.contexto!.slug}/`)) g.aqui = true;
    g.notas.push(n);
    grupos.set(chave, g);
  }
  return [...grupos.values()].sort((a, b) => Number(b.aqui) - Number(a.aqui));
}
