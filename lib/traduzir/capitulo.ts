/** Grava e atualiza arquivos de capítulo (front-matter YAML) sem ninguém editar YAML à mão. Roda no Node direto. */

export type SecaoArquivo = { ancora: string; original: string; traducao: string };
export type CapituloArquivo = { titulo: string; secoes: SecaoArquivo[] };

const aspas = (s: string) => JSON.stringify(s);

/** Bloco literal YAML (|-) indentado; vazio vira "". */
function bloco(chave: string, texto: string, recuo: string): string {
  if (!texto) return `${recuo}${chave}: ""`;
  return `${recuo}${chave}: |-\n${texto.split("\n").map((l) => `${recuo}  ${l}`).join("\n")}`;
}

export function capituloParaMd(c: CapituloArquivo): string {
  const linhas = ["---", `titulo: ${aspas(c.titulo)}`, "secoes:"];
  for (const s of c.secoes) {
    linhas.push(`  - ancora: ${aspas(s.ancora)}`);
    linhas.push(bloco("original", s.original, "    "));
    linhas.push(bloco("traducao", s.traducao, "    "));
  }
  linhas.push("---", "");
  return linhas.join("\n");
}

/** Preenche/substitui traduções por âncora. Âncora que não existe no capítulo é erro (o agente errou de arquivo). */
export function aplicarTraducao(c: CapituloArquivo, traducoes: Record<string, string>): CapituloArquivo {
  const ancoras = new Set(c.secoes.map((s) => s.ancora));
  for (const a of Object.keys(traducoes)) if (!ancoras.has(a)) throw new Error(`Âncora desconhecida no capítulo: ${a}`);
  return { ...c, secoes: c.secoes.map((s) => (s.ancora in traducoes ? { ...s, traducao: traducoes[s.ancora]!.trim() } : s)) };
}
