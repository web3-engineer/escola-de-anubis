/** Onde a página foi escrita. Montado no servidor (resolverContexto); o cliente nunca manda título nem href. */
export type ContextoPagina = { tipo: "verbete" | "livro" | "capitulo" | "trecho"; slug: string; cap?: number; ancora?: string; titulo: string; href: string };

export type PaginaCaderno = { id: string; texto: string; contexto: ContextoPagina | null; criado_em: string; atualizado_em: string };

export const LIMITE_PAGINA = 20000;
export const PREFIXO_COPIA = "(cópia guardada neste aparelho)\n\n";
