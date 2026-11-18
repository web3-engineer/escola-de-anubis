/** Preferências do leitor guardadas no aparelho. Tudo tolera localStorage indisponível (aba anônima, bloqueio). */
export const TAMANHOS_LETRA = [16, 18, 20, 23, 26] as const;
export const NIVEL_PADRAO = 2;
const CHAVE_LETRA = "anubis:letra";
const chaveProgresso = (obra: string) => `anubis:progresso:${obra}`;

function ler(chave: string): string | null {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravar(chave: string, valor: string) {
  try {
    localStorage.setItem(chave, valor);
  } catch {
    /* sem armazenamento: segue sem lembrar */
  }
}

export function lerNivelLetra(): number {
  const n = Number(ler(CHAVE_LETRA));
  return ler(CHAVE_LETRA) !== null && Number.isInteger(n) && n >= 0 && n < TAMANHOS_LETRA.length ? n : NIVEL_PADRAO;
}

export const gravarNivelLetra = (n: number) => gravar(CHAVE_LETRA, String(n));

export function lerProgresso(obra: string): { cap: number; ancora: string } | null {
  try {
    const p = JSON.parse(ler(chaveProgresso(obra)) ?? "null");
    return p && Number.isInteger(p.cap) && typeof p.ancora === "string" ? { cap: p.cap, ancora: p.ancora } : null;
  } catch {
    return null;
  }
}

export const gravarProgresso = (obra: string, p: { cap: number; ancora: string }) => gravar(chaveProgresso(obra), JSON.stringify(p));

/** Script inline que aplica o tamanho guardado antes da pintura (sem piscar). Mesmas chave e tamanhos de cima. */
export const ROTEIRO_LETRA = `try{var n=+localStorage.getItem(${JSON.stringify(CHAVE_LETRA)});var t=${JSON.stringify(TAMANHOS_LETRA)};document.documentElement.style.setProperty("--letra",(localStorage.getItem(${JSON.stringify(CHAVE_LETRA)})!==null&&t[n]?t[n]:t[${NIVEL_PADRAO}])+"px")}catch(e){}`;
