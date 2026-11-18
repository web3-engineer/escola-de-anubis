/** Regras de espaço, tráfego e ritmo da voz (plano grátis do Supabase). Só lógica: a rota aplica. */
const MB = 1024 * 1024;

/** porMinuto/porDia = sínteses novas; totalPorMinuto = qualquer pedido (inclusive do cache), para ninguém esgotar o tráfego do mês. */
export type LimitesVoz = { tetoBytes: number; alvoBytes: number; trafegoBytes: number; porMinuto: number; porDia: number; totalPorMinuto: number };

export function limitesVoz(env: Record<string, string | undefined> = process.env): LimitesVoz {
  const n = (v: string | undefined, padrao: number) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : padrao);
  return {
    tetoBytes: n(env.VOZ_TETO_MB, 700) * MB,
    alvoBytes: n(env.VOZ_ALVO_MB, 600) * MB,
    trafegoBytes: n(env.VOZ_TRAFEGO_MB, 4500) * MB,
    porMinuto: n(env.VOZ_POR_MINUTO, 20),
    porDia: n(env.VOZ_POR_DIA, 600),
    totalPorMinuto: n(env.VOZ_TOTAL_POR_MINUTO, 120),
  };
}

/**
 * Passou do teto? Devolve as chaves menos ouvidas a apagar até o total voltar ao alvo.
 * `totalBytes` = total real guardado, quando `itens` é só a lista parcial dos mais antigos (a API devolve até 1000 linhas).
 */
export function escolherDespejo(itens: { chave: string; bytes: number; ultimo_uso: string }[], tetoBytes: number, alvoBytes: number, totalBytes?: number): string[] {
  let total = totalBytes ?? itens.reduce((s, i) => s + i.bytes, 0);
  if (total <= tetoBytes) return [];
  const apagar: string[] = [];
  for (const i of [...itens].sort((a, b) => a.ultimo_uso.localeCompare(b.ultimo_uso))) {
    if (total <= alvoBytes) break;
    apagar.push(i.chave);
    total -= i.bytes;
  }
  return apagar;
}

export const mesAtual = (d = new Date()) => d.toISOString().slice(0, 7);
