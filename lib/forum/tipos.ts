import type { MidiaPronta } from "@/lib/midia/regras";
import type { Interesse } from "./interesses";

export const TIPOS_POST = {
  momento: "Momento",
  relato3h: "Relato das 3h",
  sonho: "Sonho",
  avistamento: "Avistamento",
  reflexao: "Reflexão",
  caderno: "Caderno de pesquisa",
  pergunta: "Pergunta",
  mundo: "O mundo hoje",
} as const;
export type TipoPost = keyof typeof TIPOS_POST;
export type Espaco = "forum" | "alquimia_a" | "alquimia_b";

/** `avatar_url` já vem pronto para a tela (assinado), ou null. */
export type Autor = { id: string; nome_exibicao: string; avatar_url: string | null; bio?: string | null };
/** Uma foto ou um vídeo da publicação, na ordem em que a pessoa pôs. */
export type Peca = { tipo: "foto"; url: string; proporcao: number | null } | { tipo: "video"; url: string; capa: string | null; proporcao: number | null; duracao: number };
/** O que a tela de publicar manda: a foto que já subiu ou a mídia que o servidor já preparou. */
export type Anexo = { foto: string; proporcao: number | null } | { midia: string };
export const MAX_PECAS = 4;
/** De onde veio o que A Testemunha contou. */
export type Fonte = { titulo: string; veiculo: string; url: string };
export type PostVisto = {
  id: string;
  autor: Autor;
  espaco: Espaco;
  tipo: TipoPost;
  temas: Interesse[];
  texto: string;
  caderno: Record<string, string> | null;
  ocorrido_em: string | null;
  local_texto: string | null;
  criado_em: string;
  pecas: Peca[];
  audio: MidiaPronta | null;
  fontes: Fonte[];
  ressoa: number;
  euRessoei: boolean;
  comentarios: number;
  meu: boolean;
};
export type Comentario = { id: string; autor: Autor; texto: string; criado_em: string; meu: boolean };
export type Pessoa = Autor & { interesses: string[]; em_comum: number };
/** `casa`: o feed principal, dos ADMs e das vozes da casa. */
export type FiltroFeed = { espaco: Espaco; aba?: "seguindo" | "casa"; autor?: string; tema?: Interesse };
/** Quantas publicações chegam de cada vez. */
export const LEVA = 12;
