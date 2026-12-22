/** Mensagem de qualquer erro: os do Supabase são objetos simples, e String() deles vira "[object Object]". */
export function mensagemDe(e: unknown): string {
  return e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : String(e);
}
