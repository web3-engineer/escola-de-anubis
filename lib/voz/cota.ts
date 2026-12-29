/** Regras de espaço e ritmo da voz. Só lógica: a rota aplica. */
const MB = 1024 * 1024;

/** Só o que ainda não foi gravado gasta processador e entra na conta de cada pessoa. */
export type LimitesVoz = { tetoBytes: number; alvoBytes: number; porMinuto: number; porDia: number };

export function limitesVoz(env: Record<string, string | undefined> = process.env): LimitesVoz {
  const n = (v: string | undefined, padrao: number) => (v && Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : padrao);
  return {
    tetoBytes: n(env.VOZ_TETO_MB, 6000) * MB,
    alvoBytes: n(env.VOZ_ALVO_MB, 5500) * MB,
    porMinuto: n(env.VOZ_POR_MINUTO, 20),
    porDia: n(env.VOZ_POR_DIA, 600),
  };
}

/** Passou do teto? Devolve as chaves ouvidas há mais tempo, até o total voltar ao alvo. */
export function escolherDespejo(itens: { chave: string; bytes: number; em: number }[], tetoBytes: number, alvoBytes: number): string[] {
  let total = itens.reduce((s, i) => s + i.bytes, 0);
  if (total <= tetoBytes) return [];
  const apagar: string[] = [];
  for (const i of [...itens].sort((a, b) => a.em - b.em)) {
    if (total <= alvoBytes) break;
    apagar.push(i.chave);
    total -= i.bytes;
  }
  return apagar;
}
