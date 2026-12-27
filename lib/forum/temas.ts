import { INTERESSES, type Interesse } from "./interesses";

export const MAX_TEMAS_POST = 3;
export const IDS_TEMAS = Object.keys(INTERESSES) as Interesse[];
export const ehTema = (valor: unknown): valor is Interesse => typeof valor === "string" && Object.hasOwn(INTERESSES, valor);
export function lerTemas(valor: unknown): Interesse[] | null {
  if (!Array.isArray(valor) || valor.length > MAX_TEMAS_POST || valor.some((t) => !ehTema(t)) || new Set(valor).size !== valor.length) return null;
  return valor as Interesse[];
}
export function enderecoTema(tema?: Interesse, seguindo = false): string {
  const params = new URLSearchParams();
  if (seguindo) params.set("aba", "seguindo");
  if (tema) params.set("tema", tema);
  const busca = params.toString();
  return `/forum${busca ? `?${busca}` : ""}`;
}
