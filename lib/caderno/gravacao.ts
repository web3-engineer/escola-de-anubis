export type Decisao = "inserir" | "atualizar" | "remover" | "copiar" | "nada";

/**
 * O que fazer com uma gravação do caderno, dada a versão que está no banco (ou nenhuma).
 * - Página vazia não vira linha; esvaziada, some quando o membro sai dela.
 * - Rascunho offline de uma versão que mudou depois (outro aparelho) não sobrescreve: vira cópia.
 */
export function decidirGravacao(
  existente: { texto: string; atualizado_em: string } | null,
  e: { texto: string; saindo: boolean; rascunhoDe: string | null },
): Decisao {
  const vazia = e.texto.trim() === "";
  if (!existente) return vazia ? "nada" : "inserir";
  if (e.rascunhoDe !== null) {
    if (existente.texto === e.texto) return "nada";
    if (new Date(existente.atualizado_em).getTime() > new Date(e.rascunhoDe).getTime()) return vazia ? "nada" : "copiar";
  }
  if (vazia && e.saindo) return "remover";
  return "atualizar";
}

/**
 * Marca de conflito de uma gravação: depois de uma falha (sem rede), o texto pendente é um rascunho e vai com a
 * versão que o aparelho conhecia — se a página mudou noutro aparelho nesse meio-tempo, vira cópia em vez de sobrescrever.
 */
export function marcaDeConflito(p: { salva: boolean; falhou: boolean; conhecida: string | null }): string | null {
  return p.salva && p.falhou && p.conhecida ? p.conhecida : null;
}
