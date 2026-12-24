import "server-only";
import { apagarMidia } from "@/lib/midia/disco";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** Depois das 24 horas, some de vez: a linha, a foto e o vídeo. Só espera o que tem denúncia sem resposta. */
export async function faxinaStories(agora = new Date()): Promise<number> {
  const sb = criarClienteAdmin();
  const { data, error } = await sb.from("stories").select("id, autor, foto, midia_id").lt("expira_em", agora.toISOString()).order("expira_em").limit(500);
  if (error) throw error;
  const vencidos = (data ?? []) as { id: string; autor: string; foto: string | null; midia_id: string | null }[];
  if (!vencidos.length) return 0;
  const { data: abertas, error: e1 } = await sb.from("reports").select("alvo_id").eq("alvo_tipo", "story").eq("status", "aberta");
  if (e1) throw e1;
  const espera = new Set((abertas ?? []).map((r: { alvo_id: string }) => r.alvo_id));
  const saem = vencidos.filter((v) => !espera.has(v.id));
  for (let i = 0; i < saem.length; i += 100) {
    const leva = saem.slice(i, i + 100);
    const fotos = leva.flatMap((v) => (v.foto ? [v.foto] : []));
    // A foto sai antes da linha: se falhar, a linha ainda aponta para ela e a próxima rodada tenta de novo.
    if (fotos.length) { const { error: e } = await sb.storage.from("fotos").remove(fotos); if (e) throw e; }
    const { error: e2 } = await sb.from("stories").delete().in("id", leva.map((v) => v.id));
    if (e2) throw e2;
    await Promise.all(leva.map((v) => v.midia_id && apagarMidia(v.autor, v.midia_id)));
  }
  return saem.length;
}
