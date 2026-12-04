import "server-only";

/** Chave de quem pede (para limitar tentativas): sha256 hex do primeiro IP de x-forwarded-for, senão x-real-ip, senão "sem-ip". */
export async function chaveDoPedido(h: Headers): Promise<string> {
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip")?.trim() || "sem-ip";
  const bytes = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(ip)));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}
