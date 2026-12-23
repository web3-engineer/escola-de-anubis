import { z } from "zod";
import { tituloCurto } from "@/lib/biblioteca/capa";
import type { Onde } from "@/lib/caminho/portas";

/** Uma etapa de estudo, montada pelo admin. `id` não muda depois de criado: é ele que fica na marca de quem cumpriu. */
export type Etapa = { id: string; tipo: TipoEtapa; alvo: string; texto: string };
export type TipoEtapa = "livro" | "verbete" | "caderno" | "acao" | "livre";

export const NOME_TIPO: Record<TipoEtapa, string> = {
  livro: "Ler um livro da Biblioteca",
  verbete: "Ler um verbete da Biblioteca",
  caderno: "Escrever no caderno",
  acao: "Fazer algo na Escola",
  livre: "Outra tarefa",
};

/** Os lugares da Escola aonde uma etapa pode levar. */
export const LUGARES: { href: string; nome: string; frase: string; rotulo: string }[] = [
  { href: "/ritual", nome: "Tirar a carta do dia", frase: "Tire a carta do dia e leia com calma.", rotulo: "Abrir o ritual" },
  { href: "/balanca", nome: "Pesar o coração", frase: "Pese o coração na Balança.", rotulo: "Abrir a Balança" },
  { href: "/igreja", nome: "Visitar a Igreja", frase: "Leia os dogmas e os ofícios da Igreja.", rotulo: "Abrir a Igreja" },
  { href: "/oraculo/perguntar", nome: "Perguntar ao Oráculo", frase: "Leve uma pergunta ao Oráculo.", rotulo: "Perguntar ao Oráculo" },
  { href: "/forum/novo", nome: "Escrever no Fórum", frase: "Conte à tribo o que você aprendeu.", rotulo: "Escrever no Fórum" },
  { href: "/selo", nome: "Reler o Selo", frase: "Releia o seu Selo.", rotulo: "Abrir o Selo" },
];

export const MAX_ETAPAS = 12;
export type Livro = { slug: string; titulo: string; autor?: string; capa?: string; cor?: string; capaTitulo?: boolean };
export type Acervo = { obras: Livro[]; verbetes: { slug: string; titulo: string }[] };

const EsquemaEtapas = z
  .array(z.object({ id: z.string().regex(/^[a-z0-9-]{1,40}$/), tipo: z.enum(["livro", "verbete", "caderno", "acao", "livre"]), alvo: z.string().max(120), texto: z.string().trim().max(300) }))
  .max(MAX_ETAPAS);

/** Confere as etapas contra o que existe na Biblioteca. Devolve a mensagem do primeiro problema, na língua do admin. */
export function validarEtapas(bruto: unknown, acervo: Acervo): { etapas: Etapa[] } | { erro: string } {
  const v = EsquemaEtapas.safeParse(bruto);
  if (!v.success) return { erro: `Confira as etapas: até ${MAX_ETAPAS}, com até 300 letras cada.` };
  if (new Set(v.data.map((e) => e.id)).size !== v.data.length) return { erro: "Há etapas repetidas. Remova uma e adicione de novo." };
  for (const [i, e] of v.data.entries()) {
    const n = i + 1;
    if (e.tipo === "livro" && !acervo.obras.some((o) => o.slug === e.alvo)) return { erro: `Escolha o livro da etapa ${n}.` };
    if (e.tipo === "verbete" && !acervo.verbetes.some((o) => o.slug === e.alvo)) return { erro: `Escolha o verbete da etapa ${n}.` };
    if (e.tipo === "acao" && !LUGARES.some((l) => l.href === e.alvo)) return { erro: `Escolha o lugar da etapa ${n}.` };
    if ((e.tipo === "livre" || e.tipo === "caderno") && !e.texto) return { erro: `Escreva o que fazer na etapa ${n}.` };
  }
  return { etapas: v.data.map((e) => (e.tipo === "livre" || e.tipo === "caderno" ? { ...e, alvo: "" } : e)) };
}

/** Etapa única dos estudos sem etapas próprias: ler o texto ou ver o vídeo do próprio estudo. */
const SO_ESTUDAR: Etapa = { id: "estudar", tipo: "livre", alvo: "", texto: "Estude o conteúdo desta página." };
export const etapasDe = (e: { etapas: Etapa[] }): Etapa[] => (e.etapas.length ? e.etapas : [SO_ESTUDAR]);

/** O nome do estudo que é só leitura, para o admin não precisar escrever: "Leia O Caibalion". Sem livro, vazio. */
export function tituloDaLeitura(etapas: Etapa[], acervo: Acervo): string {
  const livros = [...new Set(etapas.filter((e) => e.tipo === "livro").map((e) => e.alvo))].flatMap((alvo) => acervo.obras.find((o) => o.slug === alvo) ?? []);
  if (livros.length === 0) return "";
  return livros.length > 2 ? `Leia ${livros.length} livros da Biblioteca` : `Leia ${livros.map((l) => tituloCurto(l.titulo)).join(" e ")}`;
}

/** O que a pessoa lê e aonde vai. Um livro que saiu da Biblioteca não derruba a página: a etapa fica sem link. */
export function mostrarEtapa(e: Etapa, acervo: Acervo): { texto: string; onde: Onde | null; livro?: Livro } {
  if (e.tipo === "caderno") return { texto: e.texto, onde: { tipo: "caderno", rotulo: "Abrir o caderno" } };
  if (e.tipo === "acao") {
    const l = LUGARES.find((x) => x.href === e.alvo);
    return { texto: e.texto || (l?.frase ?? "Siga este passo."), onde: l ? { tipo: "link", href: l.href, rotulo: l.rotulo } : null };
  }
  if (e.tipo === "livro") {
    const o = acervo.obras.find((x) => x.slug === e.alvo);
    if (!o) return { texto: e.texto || "Leitura da Biblioteca.", onde: null };
    const nome = tituloCurto(o.titulo);
    return { texto: e.texto || `Leia o livro ${nome}.`, onde: { tipo: "link", href: `/biblioteca/textos/${o.slug}`, rotulo: `Abrir ${nome}` }, livro: o };
  }
  if (e.tipo === "verbete") {
    const o = acervo.verbetes.find((x) => x.slug === e.alvo);
    return { texto: e.texto || (o ? `Leia o verbete ${o.titulo.split(" (")[0]}.` : "Leitura da Biblioteca."), onde: o ? { tipo: "link", href: `/biblioteca/v/${o.slug}`, rotulo: "Ler o verbete" } : null };
  }
  return { texto: e.texto, onde: null };
}

export type EstudoDaPessoa<M> = { estudo: M; total: number; feitas: string[]; proxima: Etapa | null };

/** Junta os estudos com o que a pessoa já cumpriu. Só contam etapas que ainda existem. */
export function montarEstudos<M extends { id: string; etapas: Etapa[] }>(estudos: M[], marcas: { estudo_id: string; etapa: string }[]): EstudoDaPessoa<M>[] {
  return estudos.map((estudo) => {
    const etapas = etapasDe(estudo);
    const minhas = new Set(marcas.filter((m) => m.estudo_id === estudo.id).map((m) => m.etapa));
    const feitas = etapas.filter((e) => minhas.has(e.id)).map((e) => e.id);
    return { estudo, total: etapas.length, feitas, proxima: etapas.find((e) => !minhas.has(e.id)) ?? null };
  });
}
