/** Base inicial de referências: descrição editorial, sem atribuir interpretações modernas à fonte antiga.
 * Revisão especializada pendente; não apresentar esta base como validação científica.
 */
export const REFERENCIAS_ASTROLOGICAS = [
  {
    id: "ptolomeu-configuracoes",
    obra: "Cláudio Ptolomeu, Tetrabiblos, livro I, capítulo 13",
    fonte: "https://penelope.uchicago.edu/Thayer/E/Roman/Texts/Ptolemy/Tetrabiblos/1B%2A.html",
    cobertura: "Fonte histórica para oposição (180°), trígono (120°), quadratura (90°) e sextil (60°) entre signos. Ptolomeu classifica trígono e sextil como harmoniosos, quadratura e oposição como desarmoniosos; são categorias tradicionais, não previsões ou afirmações sobre pessoas. Não valida os orbes modernos da Escola.",
  },
  {
    id: "nasa-astronomia-astrologia",
    obra: "NASA Space Place, What Are Constellations?",
    fonte: "https://spaceplace.nasa.gov/constellations/en/",
    cobertura: "Distingue astronomia baseada em observações de astrologia como tradição de crenças; não estabelece significados para um mapa.",
  },
] as const;

export function referenciasAstrologicas(): string {
  return REFERENCIAS_ASTROLOGICAS.map((r) => `- ${r.obra}: ${r.cobertura} Fonte: ${r.fonte}`).join("\n");
}
