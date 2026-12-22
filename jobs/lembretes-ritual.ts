import { executarCiclo } from "../lib/avisos/ciclo.ts";
import { criarDepsSupabase } from "../lib/avisos/ciclo.supabase.ts";

/**
 * Lembretes do ritual (e o aviso do céu), chamados pelo agendador a cada 15 minutos. Repetir uma execução é seguro:
 * o índice único de `notificacoes` (pessoa, tipo, dia) impede aviso duplicado.
 */
export async function lembretesRitual(agora: Date) {
  const resultado = await executarCiclo(agora, criarDepsSupabase());
  console.info("Ciclo de lembretes do ritual concluído", resultado);
}
