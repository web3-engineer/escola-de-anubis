import { createHash, timingSafeEqual } from "node:crypto";

/**
 * O agendador chama a rota de cron com `Authorization: Bearer <CRON_SECRET>`. Falha fechada: sem segredo
 * configurado, ninguém entra. A comparação é em tempo constante (compara os hashes, que têm o mesmo tamanho).
 */
export function autorizadoCron(authorization: string | null, segredo: string | undefined): boolean {
  if (!segredo || !authorization?.startsWith("Bearer ")) return false;
  const enviado = authorization.slice("Bearer ".length);
  if (!enviado) return false;
  const a = createHash("sha256").update(enviado).digest();
  const b = createHash("sha256").update(segredo).digest();
  return timingSafeEqual(a, b);
}
