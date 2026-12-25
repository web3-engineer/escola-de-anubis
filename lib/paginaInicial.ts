/** A página inicial vista por quem já tem conta aberta: sem o `?conhecer`, "/" leva direto para dentro da Escola. */
export const PAGINA_INICIAL = "/?conhecer";
/** O caminho de volta, para quem está logado na página inicial. */
export type Volta = { href: string; nome: string };
