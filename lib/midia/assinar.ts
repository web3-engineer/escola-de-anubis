import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { Arquivo } from "./disco";

/** Endereços valem de 3 a 6 horas e mudam só a cada 3: o aparelho aproveita o que já baixou. */
const JANELA_S = 3 * 3600;

const chave = () => {
  const s = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!s) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createHmac("sha256", s).update("escola:midia:v1").digest();
};
const selo = (dono: string, id: string, arquivo: string, ate: number) => createHmac("sha256", chave()).update(`${dono}/${id}/${arquivo}/${ate}`).digest("base64url").slice(0, 32);

/** Só chamar para o que o banco já deixou a pessoa ver. */
export function urlMidia(dono: string, id: string, arquivo: Arquivo, agora = Date.now()): string {
  const ate = (Math.floor(agora / 1000 / JANELA_S) + 2) * JANELA_S;
  return `/midia/${dono}/${id}/${arquivo}?ate=${ate}&s=${selo(dono, id, arquivo, ate)}`;
}

export function seloValido(dono: string, id: string, arquivo: string, ate: string | null, s: string | null, agora = Date.now()): boolean {
  if (!ate || !s || !/^\d{1,12}$/.test(ate) || Number(ate) * 1000 < agora) return false;
  const certo = Buffer.from(selo(dono, id, arquivo, Number(ate))), dado = Buffer.from(s);
  return certo.length === dado.length && timingSafeEqual(certo, dado);
}
