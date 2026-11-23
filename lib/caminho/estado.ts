import { porta } from "./portas";

/**
 * - `vivida`: anterior ao capítulo em que o rito pôs a pessoa (sem pesagem registrada).
 * - `atravessada`: tem pesagem registrada.
 * - `atual`: a porta em que a pessoa está.
 * - `fechada`: ainda adiante.
 */
export type SituacaoPorta = "vivida" | "atravessada" | "atual" | "fechada";

export type Travessia = { capitulo: number; respostas: string[]; atravessado_em: string };

export type PortaNoCaminho = { capitulo: number; situacao: SituacaoPorta; travessia?: Travessia };

export const normalizarCapitulo = (n: number | null | undefined) => Math.min(7, Math.max(1, Math.trunc(n ?? 1) || 1));

/** As 7 portas na situação de hoje. Depois da 7ª pesagem, todas ficam atravessadas ou vividas. */
export function montarCaminho(capituloAtual: number | null | undefined, travessias: Travessia[]): PortaNoCaminho[] {
  const atual = normalizarCapitulo(capituloAtual);
  const porCapitulo = new Map(travessias.map((t) => [t.capitulo, t]));
  return [1, 2, 3, 4, 5, 6, 7].map((capitulo) => {
    const travessia = porCapitulo.get(capitulo);
    if (travessia && capitulo <= atual) return { capitulo, situacao: "atravessada", travessia };
    if (capitulo < atual) return { capitulo, situacao: "vivida" };
    if (capitulo === atual) return { capitulo, situacao: "atual" };
    return { capitulo, situacao: "fechada" };
  });
}

/** O caminho termina quando a 7ª porta foi pesada. */
export const caminhoCompleto = (capituloAtual: number | null | undefined, travessias: Travessia[]) =>
  normalizarCapitulo(capituloAtual) === 7 && travessias.some((t) => t.capitulo === 7);

/** Quantas provas da porta estão feitas (só conta ids que existem nela). */
export function provasFeitas(capitulo: number, feitas: Iterable<string>): number {
  const ids = new Set(porta(capitulo)?.provas.map((p) => p.id) ?? []);
  let n = 0;
  for (const f of new Set(feitas)) if (ids.has(f)) n++;
  return n;
}

/** Libera a Pesagem quando todas as provas da porta estão feitas. */
export function podePesar(capitulo: number, feitas: Iterable<string>): boolean {
  const total = porta(capitulo)?.provas.length ?? 0;
  return total > 0 && provasFeitas(capitulo, feitas) === total;
}

/** Inclinação da balança em graus: o coração começa pesado e fica leve à medida que as respostas chegam. */
export function inclinacao(respondidas: number, total = 3, maxima = 14): number {
  const faltam = Math.min(total, Math.max(0, total - respondidas));
  return total === 0 ? 0 : (maxima * faltam) / total;
}
