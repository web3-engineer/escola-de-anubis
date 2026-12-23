import { tituloCurto } from "@/lib/biblioteca/capa";
import type { LivroDoTrabalho } from "@/components/templo/RetomarEstudos";
import { mostrarEtapa, type Acervo, type Etapa, type EstudoDaPessoa } from "./etapas";

/** O primeiro livro que os estudos pendentes pedem e a pessoa ainda não marcou como lido. */
export function livroDoTrabalho(pendentes: EstudoDaPessoa<{ id: string; titulo: string; etapas: Etapa[] }>[], novos: Set<string>, acervo: Acervo): LivroDoTrabalho | null {
  for (const { estudo, feitas } of pendentes)
    for (const e of estudo.etapas) {
      if (e.tipo !== "livro" || feitas.includes(e.id)) continue;
      const { livro, texto, onde } = mostrarEtapa(e, acervo);
      if (livro && onde?.tipo === "link") return { titulo: tituloCurto(livro.titulo), autor: livro.autor, capa: livro.capa, cor: livro.cor, texto, href: onde.href, estudo: estudo.titulo, novo: novos.has(estudo.id) };
    }
  return null;
}
