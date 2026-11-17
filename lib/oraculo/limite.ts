export const LIMITE_PADRAO = Number(process.env.ORACULO_LIMITE_DIARIO ?? 20) || 20;

/** `restantes: null` = sem limite (admin). */
export function decidirLimite(usadasHoje: number, limite: number, admin: boolean): { ok: boolean; restantes: number | null } {
  if (admin) return { ok: true, restantes: null };
  const restantes = Math.max(0, limite - usadasHoje);
  return { ok: restantes > 0, restantes };
}

/** Meia-noite de hoje no horário de São Paulo (UTC−3, sem horário de verão desde 2019). */
export function inicioDoDia(agora: Date): Date {
  const local = new Date(agora.getTime() - 3 * 3600_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 3));
}

/** Quantas perguntas a pessoa já fez hoje (mensagens 'user' desde a meia-noite de São Paulo). */
export async function podePerguntar(
  supabase: { from: (t: string) => any }, // eslint-disable-line @typescript-eslint/no-explicit-any
  userId: string,
  admin: boolean,
): Promise<{ ok: boolean; restantes: number | null }> {
  if (admin) return decidirLimite(0, LIMITE_PADRAO, true);
  const { count } = await supabase
    .from("oracle_messages")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("papel", "user")
    .gte("criado_em", inicioDoDia(new Date()).toISOString());
  return decidirLimite(count ?? 0, LIMITE_PADRAO, false);
}
