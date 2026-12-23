export const TIPOS_POST = {
  momento: "Momento",
  relato3h: "Relato das 3h",
  sonho: "Sonho",
  avistamento: "Avistamento",
  reflexao: "Reflexão",
  caderno: "Caderno de pesquisa",
} as const;
export type TipoPost = keyof typeof TIPOS_POST;
export type Espaco = "forum" | "alquimia_a" | "alquimia_b";

/** `avatar_url` já vem pronto para a tela (assinado), ou null. */
export type Autor = { id: string; nome_exibicao: string; avatar_url: string | null };
export type Foto = { url: string; proporcao: number | null };
export type PostVisto = {
  id: string;
  autor: Autor;
  espaco: Espaco;
  tipo: TipoPost;
  texto: string;
  caderno: Record<string, string> | null;
  ocorrido_em: string | null;
  local_texto: string | null;
  criado_em: string;
  fotos: Foto[];
  ressoa: number;
  euRessoei: boolean;
  comentarios: number;
  meu: boolean;
};
export type Comentario = { id: string; autor: Autor; texto: string; criado_em: string; meu: boolean };
export type Pessoa = Autor & { interesses: string[]; em_comum: number };
export type FiltroFeed = { espaco: Espaco; aba?: "todos" | "seguindo"; autor?: string };
/** Quantas publicações chegam de cada vez. */
export const LEVA = 12;
