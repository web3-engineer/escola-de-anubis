/** Bloco de conteúdo da API, só com o que precisamos ler (aceita os tipos do SDK sem acoplar a eles). */
type Bloco = { type: string; content?: unknown; citations?: unknown };

const chave = (url: string) => {
  try {
    const u = new URL(url);
    u.hash = "";
    return u.toString().replace(/\/$/, "");
  } catch {
    return url.trim();
  }
};

/** URLs que vieram de verdade da busca web: resultados de `web_search_tool_result` e citações dos blocos de texto. */
export function urlsPermitidas(blocos: readonly Bloco[]): Set<string> {
  const urls = new Set<string>();
  for (const b of blocos) {
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content as { url?: unknown }[]) if (typeof r.url === "string") urls.add(r.url);
    }
    if (b.type === "text" && Array.isArray(b.citations)) {
      for (const c of b.citations as { url?: unknown }[]) if (typeof c.url === "string") urls.add(c.url);
    }
  }
  return urls;
}

/** Trechos que a busca web citou, com os títulos das páginas: prova para as aspas da resposta. */
export const citadosNaBusca = (blocos: readonly Bloco[]): string[] =>
  blocos.flatMap((b) => {
    const itens = b.type === "text" ? b.citations : b.type === "web_search_tool_result" ? b.content : null;
    return Array.isArray(itens) ? (itens as { cited_text?: unknown; title?: unknown }[]).flatMap((i) => [i.cited_text, i.title]).filter((t): t is string => typeof t === "string") : [];
  });

/** Link interno da Escola: começa com uma barra só (não "//host" nem "/\\host", que o navegador leva para fora). */
export const ehInterno = (url: string) => /^\/(?![\/\\])/.test(url) || url.startsWith("#");

/**
 * Regra "sem fake": todo link externo que não veio da busca sai do texto. Link Markdown inventado vira só o rótulo;
 * URL solta (com ou sem esquema, qualquer caixa) inventada some; imagem vira o texto alternativo; definição de
 * referência inventada some. Links internos (/biblioteca/...) e [[slug]] ficam.
 */
export function limparLinks(md: string, permitidas: Set<string>): string {
  const ok = new Set([...permitidas].map(chave));
  const permitida = (url: string) => ok.has(chave(/^www\./i.test(url) ? `https://${url}` : url));
  const guardados: string[] = [];
  const guardar = (s: string) => `\u0000${guardados.push(s) - 1}\u0000`;

  let s = md.replace(/!\[([^\]\n]*)\]\([^)\n]*\)/g, "$1");
  s = s.replace(/^ {0,3}\[[^\]\n]+\]:[ \t]*<?([^\s>]+)>?.*$/gm, (todo, url: string) => (ehInterno(url) || permitida(url) ? guardar(todo) : ""));
  s = s.replace(/\[([^\]\n]+)\]\(\s*<?([^)\s>]+)>?(?:\s+"[^"\n]*")?\s*\)/g, (todo, rotulo: string, url: string) =>
    ehInterno(url) || permitida(url) ? guardar(todo) : rotulo,
  );
  s = s.replace(/(?:https?:\/\/|www\.)[^\s<>()\]]+/gi, (bruta) => {
    const url = bruta.replace(/[.,;:!?'"»]+$/, "");
    const resto = bruta.slice(url.length);
    return permitida(url) ? guardar(url) + resto : resto;
  });
  return s.replace(/\u0000(\d+)\u0000/g, (_, i: string) => guardados[Number(i)]!);
}
