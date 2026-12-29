import type { Capitulo } from "@/lib/biblioteca/carregar";

/** Livros colocados na Biblioteca: os da própria pessoa, que só ela vê, e os que o admin põe para todos (sem dono, com estante). */
export type CapituloBruto = { titulo: string; paragrafos: string[] };
export type LivroBruto = { titulo: string; autor: string; idioma: string; capitulos: CapituloBruto[] };
export type LivroPessoal = { id: string; user_id: string | null; estante: string | null; titulo: string; autor: string; idioma: string; origem: "arquivo" | "acervo"; origem_id: string | null; sumario: string[]; palavras: number; criado_em: string };

export const MAX_LIVROS = 100;
export const MAX_LIVROS_ESCOLA = 1000;
export const daEscola = (l: Pick<LivroPessoal, "user_id">) => l.user_id === null;
/** Texto de um livro inteiro, em caracteres (a Bíblia tem uns 4 milhões). */
export const MAX_TEXTO = 7_000_000;
export const MAX_CAPITULOS = 1500;
export const FORMATOS = ".epub,.pdf,.docx,.txt,application/epub+zip,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain";

/** Nome da obra no leitor, na voz e nas notas: "meu-<id>" para os livros da pessoa. */
const MEU = /^meu-([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/;
export const obraDoLivro = (id: string) => `meu-${id}`;
export const idDaObra = (obra: string): string | null => MEU.exec(obra)?.[1] ?? null;
/** Trecho de um livro da pessoa: "p3-12" é o 12º parágrafo do capítulo 3. */
export const ancoraDoParagrafo = (cap: number, n: number) => `p${cap}-${n}`;
/** O texto guardado de um livro, na forma do leitor. */
export const emCapitulos = (brutos: CapituloBruto[]): Capitulo[] =>
  brutos.map((x, i) => ({ n: i + 1, titulo: x.titulo, secoes: x.paragrafos.map((p, j) => ({ ancora: ancoraDoParagrafo(i + 1, j + 1), original: "", traducao: p })) }));
export const rotuloAncora = (a: string) => (/^p\d+-\d+$/.test(a) ? `§ ${a.split("-")[1]}` : a.replace("-", ":"));

/** Uma falha com frase pronta para a pessoa. */
export class FalhaLivro extends Error {}

/** Cor da capa desenhada: sempre a mesma para o mesmo livro. */
const CORES = ["#5a2a27", "#23404a", "#3c3a1f", "#40284f", "#2c4632", "#54391f", "#27324f", "#4d2438"];
export const corDoLivro = (id: string) => CORES[parseInt(id.slice(0, 4), 16) % CORES.length] ?? CORES[0]!;

/** O livro da pessoa como a estante o mostra: capa desenhada, lombada pela quantidade de texto. */
export const naEstante = (l: LivroPessoal) => ({ obra: obraDoLivro(l.id), titulo: l.titulo, autor: l.autor, capaCor: corDoLivro(l.id), paginasAprox: Math.max(20, Math.round(l.palavras / 300)) });
/** O livro da Escola na prateleira escolhida pelo admin. */
export const naBiblioteca = (l: LivroPessoal) => ({ ...naEstante(l), estante: l.estante ?? "" });
