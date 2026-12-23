import type { Frase } from "@/lib/pergaminho/frases";

/** O que o Templo entrega a cada visita. */
export type Palavra = { rotulo: string; texto: string; de?: string; href: string; acao: string };

type Fontes = { frases: Frase[]; doDia: number; praticas: string[]; fase: string; leitura: { titulo: string; resumo: string; slug: string } | null };

/** A ordem do dia: a primeira visita abre o pergaminho; as seguintes alternam lua, leitura e outros trechos dos livros. */
export function palavrasDoDia({ frases, doDia, praticas, fase, leitura }: Fontes): Palavra[] {
  const trecho = (i: number, rotulo: string): Palavra | null => {
    const f = frases.length > i ? frases[(doDia + i * 5) % frases.length]! : null;
    return f && { rotulo, texto: f.texto, de: `${f.autor}, ${f.obra}`, href: f.link, acao: "Ler no livro" };
  };
  const lua = (i: number): Palavra | null => (praticas[i] ? { rotulo: `Prática da ${fase}`, texto: praticas[i]!, href: "/templo/lua", acao: "Ver a fase da Lua" } : null);
  const lista = [
    trecho(0, "Pergaminho do dia"),
    lua(0),
    leitura && { rotulo: "Leitura para você", texto: leitura.resumo, de: leitura.titulo, href: `/biblioteca/v/${leitura.slug}`, acao: "Ler o verbete" },
    trecho(1, "Dos livros da Escola"),
    lua(1),
    trecho(2, "Dos livros da Escola"),
    lua(2),
    trecho(3, "Dos livros da Escola"),
  ];
  const vistos = new Set<string>();
  return lista.filter((p): p is Palavra => p !== null && !vistos.has(p.texto) && Boolean(vistos.add(p.texto)));
}
