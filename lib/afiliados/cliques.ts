import "server-only";
import { createHmac } from "node:crypto";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { dataEmSaoPaulo } from "@/lib/templo/dia";

// Telegram, LinkedIn e Pinterest só pelo "bot" do nome: o navegador de dentro desses apps também os cita, e é gente.
const ROBO = /bot|crawler|spider|preview|facebookexternalhit|facebot|whatsapp|slack|discord|skypeuri|embedly|iframely|vkshare|headless/i;

/** Robôs que montam a prévia do link nos apps de conversa não contam como clique. */
export function ehRoboDePrevia(ua: string | null): boolean {
  return !ua || ROBO.test(ua);
}

/** Marca do visitante no dia: HMAC com a chave do servidor, que não volta ao IP sem ela. */
export function resumoVisitante(ip: string, ua: string, dia: string, chave: string): string {
  return createHmac("sha256", chave).update(`${dia}|${ip}|${ua}`).digest("hex");
}

/** Um clique por visitante, link e dia. Falhas só vão para o log: a página já foi entregue. */
export async function registrarClique(linkId: string, h: Headers): Promise<void> {
  const ua = h.get("user-agent");
  if (ehRoboDePrevia(ua)) return;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!chave) return;
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0]!.trim() || h.get("x-real-ip") || "";
  const d = dataEmSaoPaulo(new Date());
  const dia = `${d.ano}-${String(d.mes).padStart(2, "0")}-${String(d.dia).padStart(2, "0")}`;
  try {
    const { error } = await criarClienteAdmin()
      .from("afiliados_cliques")
      .upsert({ link_id: linkId, dia, visitante: resumoVisitante(ip, ua ?? "", dia, chave) }, { onConflict: "link_id,dia,visitante", ignoreDuplicates: true });
    if (error) console.error("Falha ao contar clique de afiliado:", error.message);
  } catch (e) {
    console.error("Falha ao contar clique de afiliado:", e instanceof Error ? e.message : String(e));
  }
}
