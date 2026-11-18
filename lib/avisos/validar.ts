import { z } from "zod";

/**
 * Serviços de push dos navegadores. O servidor envia a notificação para o `endpoint` que o cliente informou, então
 * aceitar qualquer URL deixaria alguém apontar o servidor para um endereço interno (SSRF). Só estes hosts passam.
 */
export const HOSTS_PUSH: readonly string[] = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "*.push.apple.com", "*.notify.windows.com"];

export function endpointPermitido(endpoint: string): boolean {
  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "") return false;
  const host = url.hostname.toLowerCase();
  return HOSTS_PUSH.some((h) => (h.startsWith("*.") ? host.endsWith(h.slice(1)) && host.length > h.length - 1 : host === h));
}

/** Inscrição de push como o navegador entrega (`PushSubscription.toJSON()`), já com o endpoint verificado. */
export const EsquemaInscricao = z.object({
  endpoint: z.string().max(2048).refine(endpointPermitido, "Endpoint de push não reconhecido."),
  p256dh: z.string().min(1).max(256),
  auth: z.string().min(1).max(128),
});
export type InscricaoCliente = z.infer<typeof EsquemaInscricao>;

/** Chave pública VAPID (base64url, sem padding) em bytes, o formato que `pushManager.subscribe` pede. */
export function urlBase64ParaBytes(base64: string): Uint8Array {
  const preenchido = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const bin = atob(preenchido.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}
