import { handleSchedule } from "@vercel/schedules";
import { executarCiclo } from "../lib/avisos/ciclo.ts";
import { criarDepsSupabase } from "../lib/avisos/ciclo.supabase.ts";

/**
 * Lembretes do ritual (e o aviso do céu), a cada 15 minutos, como função privada da Vercel Schedules:
 * só o agendador da Vercel invoca, sem rota pública nem CRON_SECRET. Repetir uma execução é seguro:
 * o índice único de `notificacoes` (pessoa, tipo, dia) impede aviso duplicado.
 */
export const POST = handleSchedule(async (meta) => {
  const resultado = await executarCiclo(new Date(), criarDepsSupabase());
  console.info("Ciclo de lembretes do ritual concluído", { execucao: meta.executionId, ...resultado });
});
