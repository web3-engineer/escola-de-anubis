import { tituloCurto } from "@/lib/biblioteca/capa";
import type { LivroDoTrabalho } from "@/components/templo/RetomarEstudos";
import { etapasDe, mostrarEtapa, type Acervo, type Etapa, type EstudoDaPessoa } from "./etapas";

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

/** Se tudo o que falta estudar é um livro só, o link dele: o passo do dia abre a leitura sem parada no meio. */
export function livroUnico(pendentes: EstudoDaPessoa<{ id: string; etapas: Etapa[] }>[], acervo: Acervo): string | null {
  const faltam = pendentes.flatMap(({ estudo, feitas }) => etapasDe(estudo).filter((e) => !feitas.includes(e.id)));
  if (faltam.length === 0 || faltam.some((e) => e.tipo !== "livro" || e.alvo !== faltam[0]!.alvo)) return null;
  const { onde } = mostrarEtapa(faltam[0]!, acervo);
  return onde?.tipo === "link" ? onde.href : null;
}

export type EtapaDoLivro = { estudo: string; etapa: string; texto: string; feita: boolean };
/** As etapas de estudo que pedem este livro, para a pessoa concluir ali mesmo, no fim da página. */
export const etapasDoLivro = (estudos: EstudoDaPessoa<{ id: string; etapas: Etapa[] }>[], obra: string, acervo: Acervo): EtapaDoLivro[] =>
  estudos.flatMap(({ estudo, feitas }) =>
    estudo.etapas.filter((e) => e.tipo === "livro" && e.alvo === obra).map((e) => ({ estudo: estudo.id, etapa: e.id, texto: mostrarEtapa(e, acervo).texto, feita: feitas.includes(e.id) })),
  );
