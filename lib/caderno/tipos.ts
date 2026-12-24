/** Onde a página foi escrita. Montado no servidor (resolverContexto); o cliente nunca manda título nem href. */
export type ContextoPagina = { tipo: "verbete" | "livro" | "capitulo" | "trecho" | "carta"; slug: string; cap?: number; ancora?: string; titulo: string; href: string };

export type PaginaCaderno = { id: string; texto: string; contexto: ContextoPagina | null; criado_em: string; atualizado_em: string };

/** A nota de uma carta do ritual mora na própria tiragem; no caderno ela aparece como "carta:<id da tiragem>". */
const CARTA = "carta:";
export const idDaCarta = (tiragem: string) => CARTA + tiragem;
export const tiragemDaNota = (id: string) => (id.startsWith(CARTA) ? id.slice(CARTA.length) : null);

export const LIMITE_PAGINA = 20000;
export const LIMITE_CARTA = 2000;
export const PREFIXO_COPIA = "(cópia guardada neste aparelho)\n\n";
