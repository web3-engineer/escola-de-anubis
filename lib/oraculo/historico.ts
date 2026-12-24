import type Anthropic from "@anthropic-ai/sdk";

type Msg = Anthropic.Beta.BetaMessageParam;
export type MensagemGuardada = { papel: string; conteudo: unknown; texto: string | null; no_historico: boolean };

/** As últimas trocas voltam como foram (com ferramentas e raciocínio); as de antes, só com o que foi dito. */
export const TROCAS_INTEIRAS = 3;
export const MAX_LETRAS_ANTIGAS = 60_000;

/**
 * O histórico que volta para o modelo. Uma conversa com Anúbis não tem fim previsto: sem isto, cada pergunta
 * reenviaria todas as pesquisas já feitas, até não caber mais. O que ficou de fora continua ao alcance da
 * ferramenta `lembrar_conversas`.
 */
export function montarHistorico(guardadas: MensagemGuardada[]): Msg[] {
  // Perguntas recusadas ficam na tela, mas não voltam para o modelo.
  const trocas: { pergunta: MensagemGuardada; resposta: MensagemGuardada }[] = [];
  let aberta: MensagemGuardada | null = null;
  for (const m of guardadas) {
    if (!m.no_historico) continue;
    if (m.papel === "user") aberta = m;
    else if (aberta) { trocas.push({ pergunta: aberta, resposta: m }); aberta = null; }
  }
  const corte = Math.max(0, trocas.length - TROCAS_INTEIRAS);
  const antigas: Msg[] = [];
  let letras = 0;
  for (const t of trocas.slice(0, corte).reverse()) {
    const p = t.pergunta.texto?.trim();
    const r = t.resposta.texto?.trim();
    if (!p || !r) continue;
    letras += p.length + r.length;
    if (letras > MAX_LETRAS_ANTIGAS) break;
    antigas.unshift({ role: "user", content: p }, { role: "assistant", content: r });
  }
  const recentes = trocas.slice(corte).flatMap((t) => [t.pergunta.conteudo as Msg, ...(t.resposta.conteudo as Msg[])]);
  return [...antigas, ...recentes];
}

/**
 * As duas linhas de uma troca, sempre com os mesmos campos: ao gravar várias linhas de uma vez, o banco recebe nulo
 * no campo que faltar em uma delas (e não o valor padrão), e `links_validos` não aceita nulo.
 */
export function linhasDaTroca(t: { conversa: string; membro: string; pergunta: string; turno: Msg[]; texto: string; links: string[]; noHistorico: boolean; tokensEntrada: number; tokensSaida: number }) {
  const comum = { thread_id: t.conversa, user_id: t.membro, no_historico: t.noHistorico };
  return [
    { ...comum, papel: "user", conteudo: { role: "user", content: t.pergunta }, texto: t.pergunta, links_validos: [] as string[], tokens_entrada: null as number | null, tokens_saida: null as number | null },
    { ...comum, papel: "assistant", conteudo: t.turno, texto: t.texto, links_validos: t.links, tokens_entrada: t.tokensEntrada, tokens_saida: t.tokensSaida },
  ];
}
