const plano = (s: string) => ` ${s.replace(/\\[nrt"]/g, " ").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim()} `;

/** Frase curta entre aspas é destaque ou expressão; a partir daqui já é citação e precisa de prova. */
const MIN_PALAVRAS = 6;

const ENTRE_ASPAS = /“([^“”\n]+)”|«([^«»\n]+)»|(?<![\w=])"([^"\n]+)"/g;

/**
 * O que já saiu entre aspas (e portanto foi conferido) numa resposta antiga. Só isto serve de prova depois: o resto
 * são palavras de Anúbis, e uma citação que perdeu as aspas ontem não pode ganhá-las de volta hoje.
 */
export const citacoesDe = (texto: string): string[] => [...texto.matchAll(ENTRE_ASPAS)].map((m) => (m[1] ?? m[2] ?? m[3])!);

/**
 * Regra "sem fake" das citações: aspas só ficam se as palavras estão mesmo em `provas` (o que as ferramentas
 * devolveram, o que a busca citou e o que a pessoa disse). Sem prova, a frase continua, sem as aspas: vira resumo.
 */
export function conferirCitacoes(texto: string, provas: string[]): string {
  const base = provas.map(plano).join("|");
  return texto.replace(ENTRE_ASPAS, (todo, a?: string, b?: string, c?: string) => {
    const dentro = (a ?? b ?? c)!;
    // Reticências marcam corte: cada pedaço precisa existir.
    const pedacos = dentro.split(/…|\.{3}|\[[^\]]*\](?!\()/).map(plano).filter((p) => p.trim());
    if (pedacos.join(" ").trim().split(/\s+/).length < MIN_PALAVRAS) return todo;
    return pedacos.every((p) => base.includes(p)) ? todo : dentro;
  });
}
