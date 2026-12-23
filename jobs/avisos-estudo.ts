import { enviarAvisosPendentes } from "../lib/avisos/pendentes.ts";

/** Estudos novos para quem estava no horário de silêncio quando saíram. */
export async function avisosDeEstudo(agora: Date) {
  console.info("Avisos pendentes concluídos", { enviados: await enviarAvisosPendentes(agora) });
}
