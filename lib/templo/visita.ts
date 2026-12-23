const CHAVE = "anubis:templo";

/** Quantas vezes o Templo já foi aberto hoje neste aparelho, antes de agora (0 na primeira). Conta esta visita. */
export function contarVisita(dia: string): number {
  try {
    const v = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { dia?: string; n?: number } | null;
    const n = v?.dia === dia && Number.isInteger(v.n) && v.n! >= 0 ? v.n! : 0;
    localStorage.setItem(CHAVE, JSON.stringify({ dia, n: n + 1 }));
    return n;
  } catch {
    return 0;
  }
}
