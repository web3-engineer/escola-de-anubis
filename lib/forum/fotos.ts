import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

const VALE_S = 3 * 3600;
const REUSAR_MS = 1.5 * 3600 * 1000;
const MAXIMO = 5000;
const guardados = new Map<string, { url: string; ate: number }>();

/**
 * Endereços assinados das fotos (o bucket é fechado). Só recebe caminhos que o banco já deixou a pessoa ver. O mesmo
 * endereço serve por uma hora e meia: sem isso, cada visita baixaria de novo todas as fotos.
 */
export async function assinarFotos(sb: SupabaseClient, caminhos: string[], agora = Date.now()): Promise<Map<string, string>> {
  const unicos = [...new Set(caminhos)];
  const faltam = unicos.filter((c) => (guardados.get(c)?.ate ?? 0) <= agora);
  if (faltam.length) {
    const { data } = await sb.storage.from("fotos").createSignedUrls(faltam, VALE_S);
    if (guardados.size > MAXIMO) guardados.clear();
    for (const a of data ?? []) if (a.path && a.signedUrl) guardados.set(a.path, { url: a.signedUrl, ate: agora + REUSAR_MS });
  }
  return new Map(unicos.flatMap((c) => { const g = guardados.get(c); return g ? [[c, g.url] as const] : []; }));
}

const PASTA = "fotos/";
/** Troca o avatar guardado no perfil pelo endereço que a tela pode abrir. */
export async function comAvatar<T extends { avatar_url: string | null }>(sb: SupabaseClient, pessoas: T[]): Promise<T[]> {
  const caminho = (p: T) => (p.avatar_url?.startsWith(PASTA) ? p.avatar_url.slice(PASTA.length) : null);
  const urls = await assinarFotos(sb, pessoas.map(caminho).filter((c): c is string => c !== null));
  return pessoas.map((p) => { const c = caminho(p); return c === null ? p : { ...p, avatar_url: urls.get(c) ?? null }; });
}
