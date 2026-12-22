/** Endereço público do app a partir dos cabeçalhos do pedido (http só no localhost). */
export function origemDe(h: Headers): string {
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const local = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  return `${h.get("x-forwarded-proto") ?? (local ? "http" : "https")}://${host}`;
}
