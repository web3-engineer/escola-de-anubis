import { escreverReservado, reservarRascunho } from "../lib/testemunha/gerar.ts";

/**
 * O rascunho do dia da Testemunha (o agendador a embrulha em `umaVezPorDia`). Só escreve: quem publica é alguém do
 * painel. Repetir é seguro: o banco dá uma vez por dia e para na terceira falha.
 */
export async function rascunhoTestemunha(agora: Date) {
  if (!process.env.ANTHROPIC_API_KEY) return;
  const { id } = await reservarRascunho(true);
  if (!id) return;
  await escreverReservado(id, agora);
  console.info("A Testemunha: rascunho do dia pronto para leitura");
}
