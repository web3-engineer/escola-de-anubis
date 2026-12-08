const REAIS = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const DATA = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric" });

/** "R$ 1.234,56" com espaço comum; negativo como "-R$ 12,00". */
export function formatarReais(centavos: number): string {
  const texto = REAIS.format(Math.abs(centavos) / 100).replace(/\s/g, " ");
  return centavos < 0 ? `-${texto}` : texto;
}

/** "dd/mm/aaaa" no horário de Brasília. */
export function formatarData(iso: string): string {
  return DATA.format(new Date(iso));
}

/** Lê "50", "50,00" ou "1.234,5" e devolve centavos; null se não for um valor. */
export function reaisParaCentavos(s: string): number | null {
  const t = s.trim().replace(/^R\$\s*/, "");
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(t)) return null;
  const [inteiro, frac = ""] = t.replace(/\./g, "").split(",");
  return Number(inteiro) * 100 + Number(frac.padEnd(2, "0"));
}
