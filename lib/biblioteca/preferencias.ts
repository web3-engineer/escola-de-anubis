import { ehVoz, VOZ_PADRAO, type VozId } from "@/lib/voz/vozes";

/** Preferências do leitor guardadas no aparelho. Tudo tolera localStorage indisponível (aba anônima, bloqueio). */
export const TAMANHOS_LETRA = [16, 18, 20, 23, 26] as const;
export const NIVEL_PADRAO = 2;
const CHAVE_LETRA = "anubis:letra";
const PREFIXO_PROGRESSO = "anubis:progresso:";
const chaveProgresso = (obra: string) => `${PREFIXO_PROGRESSO}${obra}`;
const CHAVE_VOZ = "anubis:voz";
const CHAVE_ULTIMO_VERBETE = "anubis:ultimo-verbete";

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

/** A voz que lê os livros neste aparelho. */
export function lerVoz(): VozId {
  const v = ler(CHAVE_VOZ);
  return ehVoz(v) ? v : VOZ_PADRAO;
}
export const gravarVoz = (v: VozId) => gravar(CHAVE_VOZ, v);

/** `parte`: quanto do livro ficou para trás (0 a 1). Os lugares guardados antes dela não a têm. */
type Progresso = { cap: number; ancora: string; em: number; parte?: number };

function progressoDe(bruto: string | null): Progresso | null {
  try {
    const p = JSON.parse(bruto ?? "null");
    if (!p || !Number.isInteger(p.cap) || typeof p.ancora !== "string") return null;
    return { cap: p.cap, ancora: p.ancora, em: Number.isFinite(p.em) ? p.em : 0, ...(Number.isFinite(p.parte) ? { parte: Math.min(1, Math.max(0, p.parte)) } : {}) };
  } catch {
    return null;
  }
}

export function lerProgresso(obra: string): { cap: number; ancora: string } | null {
  const p = progressoDe(ler(chaveProgresso(obra)));
  return p && { cap: p.cap, ancora: p.ancora };
}

/** Grava onde a pessoa parou, com a hora (para o Templo saber qual leitura é a mais recente). */
export const gravarProgresso = (obra: string, p: { cap: number; ancora: string; parte?: number }) =>
  gravar(chaveProgresso(obra), JSON.stringify({ cap: p.cap, ancora: p.ancora, em: Date.now(), parte: p.parte }));

/** Todas as leituras guardadas no aparelho, da mais recente à mais antiga (as de antes da data vão ao fim). */
export function listarProgressos(): ({ obra: string } & Progresso)[] {
  const lista: ({ obra: string } & Progresso)[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const chave = localStorage.key(i);
      if (!chave?.startsWith(PREFIXO_PROGRESSO)) continue;
      const p = progressoDe(ler(chave));
      if (p) lista.push({ obra: chave.slice(PREFIXO_PROGRESSO.length), ...p });
    }
  } catch {
    return [];
  }
  return lista.sort((a, b) => b.em - a.em);
}

export const gravarUltimoVerbete = (slug: string) => gravar(CHAVE_ULTIMO_VERBETE, JSON.stringify({ slug, em: Date.now() }));

export function lerUltimoVerbete(): { slug: string; em: number } | null {
  try {
    const v = JSON.parse(ler(CHAVE_ULTIMO_VERBETE) ?? "null");
    return v && typeof v.slug === "string" && Number.isFinite(v.em) ? { slug: v.slug, em: v.em } : null;
  } catch {
    return null;
  }
}

/** Script inline que aplica o tamanho guardado antes da pintura (sem piscar). Mesmas chave e tamanhos de cima. */
export const ROTEIRO_LETRA = `try{var n=+localStorage.getItem(${JSON.stringify(CHAVE_LETRA)});var t=${JSON.stringify(TAMANHOS_LETRA)};document.documentElement.style.setProperty("--letra",(localStorage.getItem(${JSON.stringify(CHAVE_LETRA)})!==null&&t[n]?t[n]:t[${NIVEL_PADRAO}])+"px")}catch(e){}`;
