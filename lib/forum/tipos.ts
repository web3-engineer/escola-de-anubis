export const TIPOS_POST = {
  relato3h: "Relato das 3h",
  sonho: "Sonho",
  avistamento: "Avistamento",
  reflexao: "Reflexão",
  caderno: "Caderno de pesquisa",
} as const;
export type TipoPost = keyof typeof TIPOS_POST;
export type Espaco = "forum" | "alquimia_a" | "alquimia_b";

export type Autor = { id: string; nome_exibicao: string; avatar_url: string | null };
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
  fotos: string[];
  ressoa: number;
  euRessoei: boolean;
  comentarios: number;
  meu: boolean;
};
