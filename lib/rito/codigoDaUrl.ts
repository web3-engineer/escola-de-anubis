/** Código do convite vindo de ?codigo= na URL: maiúsculas, sem espaços nas pontas; vazio se não tiver o formato de código. */
export function codigoDaUrl(v: string | string[] | undefined): string {
  const bruto = (Array.isArray(v) ? v[0] : v) ?? "";
  const codigo = bruto.trim().toUpperCase();
  return /^[A-Z0-9-]{6,32}$/.test(codigo) ? codigo : "";
}
