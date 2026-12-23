/** Até quando o céu de agora já foi visto neste aparelho: uma vez de dia e uma vez de noite. */
const CHAVE = "anubis:ceu-visto-ate";
let naMemoria = 0;

export function ceuJaVisto(agora = Date.now()) {
  try {
    return agora < Math.max(naMemoria, Number(localStorage.getItem(CHAVE)) || 0);
  } catch {
    return agora < naMemoria;
  }
}
export function marcarCeuVisto(ate: number) {
  naMemoria = ate;
  try {
    localStorage.setItem(CHAVE, String(ate));
  } catch {
    // Navegação privada: vale até recarregar.
  }
}
