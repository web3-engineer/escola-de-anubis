import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Travessia } from "./estado";

/** Ids das provas marcadas numa porta. */
export async function provasMarcadas(sb: SupabaseClient, userId: string, capitulo: number): Promise<string[]> {
  const { data } = await sb.from("caminho_provas").select("prova").eq("user_id", userId).eq("capitulo", capitulo);
  return (data ?? []).map((r: { prova: string }) => r.prova);
}

/** Quando a pessoa deu o último passo no caminho: uma prova, uma etapa de estudo ou uma travessia. */
export async function ultimoPasso(sb: SupabaseClient, userId: string): Promise<string | null> {
  const ultima = (tabela: string, quando: string) => sb.from(tabela).select(quando).eq("user_id", userId).order(quando, { ascending: false }).limit(1).maybeSingle<Record<string, string>>().then((r) => r.data?.[quando] ?? null);
  const datas = await Promise.all([ultima("caminho_provas", "feito_em"), ultima("estudo_etapas_feitas", "feito_em"), ultima("caminho_travessias", "atravessado_em")]);
  return datas.filter((d): d is string => d !== null).sort((a, b) => Date.parse(b) - Date.parse(a))[0] ?? null;
}

/** Todas as travessias do membro, da primeira porta à última. */
export async function travessias(sb: SupabaseClient, userId: string): Promise<Travessia[]> {
  const { data } = await sb.from("caminho_travessias").select("capitulo, respostas, atravessado_em").eq("user_id", userId).order("capitulo");
  return (data ?? []).map((r: { capitulo: number; respostas: unknown; atravessado_em: string }) => ({
    capitulo: r.capitulo,
    respostas: Array.isArray(r.respostas) ? r.respostas.map(String) : [],
    atravessado_em: r.atravessado_em,
  }));
}
