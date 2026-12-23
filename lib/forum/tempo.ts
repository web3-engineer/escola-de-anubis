/** "agora", "5 min", "3 h", "2 d" e, depois de uma semana, a data. */
export function haQuanto(iso: string, agora: Date = new Date()): string {
  const min = Math.floor((agora.getTime() - Date.parse(iso)) / 60_000);
  if (min < 1) return "agora";
  if (min < 60) return `${min} min`;
  if (min < 24 * 60) return `${Math.floor(min / 60)} h`;
  if (min < 7 * 24 * 60) return `${Math.floor(min / (24 * 60))} d`;
  return new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short", timeZone: "America/Sao_Paulo" }).format(new Date(iso));
}
