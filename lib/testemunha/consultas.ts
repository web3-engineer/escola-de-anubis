import "server-only";
import type { Fonte } from "@/lib/forum/tipos";
import type { exigirAdmin } from "@/lib/sessao";

type Sessao = Awaited<ReturnType<typeof exigirAdmin>>;
export type LinhaRascunho = { id: string; dia: string; estado: "escrevendo" | "rascunho" | "publicado" | "descartado" | "falhou"; texto: string; fontes: Fonte[]; post_id: string | null; criado_em: string; tokens_entrada: number; tokens_saida: number };

const CAMPOS = "id, dia, estado, texto, fontes, post_id, criado_em, tokens_entrada, tokens_saida";

export async function painelTestemunha(s: Sessao) {
  const [{ data: conta }, { data: abertos }, { data: publicados }, { data: ultimo }] = await Promise.all([
    s.supabase.from("profiles").select("id, codinome").eq("testemunha", true).maybeSingle<{ id: string; codinome: string | null }>(),
    s.supabase.from("testemunha_rascunhos").select(CAMPOS).eq("estado", "rascunho").order("criado_em", { ascending: false }).limit(10),
    s.supabase.from("testemunha_rascunhos").select(CAMPOS).eq("estado", "publicado").order("decidido_em", { ascending: false }).limit(5),
    s.supabase.from("testemunha_rascunhos").select("estado, criado_em").order("criado_em", { ascending: false }).limit(1).maybeSingle<{ estado: LinhaRascunho["estado"]; criado_em: string }>(),
  ]);
  // Quem parou no meio (o servidor caiu) já não está escrevendo.
  const escrevendo = ultimo?.estado === "escrevendo" && Date.now() - Date.parse(ultimo.criado_em) < 15 * 60_000;
  return { conta, abertos: (abertos ?? []) as LinhaRascunho[], publicados: (publicados ?? []) as LinhaRascunho[], escrevendo, falhou: ultimo?.estado === "falhou" };
}
