/** As duas primeiras linhas com texto de uma página, para listas ("Suas notas", "Meu caderno"). */
export function previaDaPagina(texto: string, limite = 140): string {
  const linhas = texto.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 2);
  if (linhas.length === 0) return "(página em branco)";
  return linhas.map((l) => (l.length > limite ? `${l.slice(0, limite)}…` : l)).join(" · ");
}
