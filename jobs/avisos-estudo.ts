import { enviarAvisosDeEstudo } from "../lib/avisos/estudos.ts";

/** Estudos novos para quem estava no horário de silêncio quando saíram. */
export async function avisosDeEstudo(agora: Date) {
  console.info("Avisos de estudo concluídos", { enviados: await enviarAvisosDeEstudo(agora) });
}
