import "server-only";
import { moverMidia } from "@/lib/midia/disco";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import type { Anexo, TipoPost } from "@/lib/forum/tipos";

type Publicacao = { tipo: TipoPost; texto: string; anexos: Anexo[]; temas?: string[] };
const ANEXO = "Um dos anexos não foi aceito. Tire e ponha de novo.";
const NAO_DEU = "Não consegui publicar. Tente de novo.";

/**
 * Publica em nome de Nefertite. Quem chama já conferiu que é um ADM. O ADM sobe as fotos e os vídeos na própria pasta;
 * aqui eles passam para a dela, porque o banco só aceita numa publicação o que é de quem publica.
 */
export async function publicarComoNefertite(adm: string, d: Publicacao): Promise<{ id: string } | { erro: string }> {
  const sb = criarClienteAdmin();
  const { data: ela } = await sb.from("profiles").select("id, suspenso").eq("nefertite", true).maybeSingle<{ id: string; suspenso: boolean }>();
  if (!ela) return { erro: "Nefertite ainda não existe. Abra a página dela no painel." };
  if (ela.suspenso) return { erro: "A conta Nefertite está suspensa." };
  const midias = d.anexos.flatMap((a) => ("midia" in a ? [a.midia] : []));
  if (midias.length) {
    const { data } = await sb.from("midias").select("id, post_images(id), stories(id), lives(id)").in("id", midias).eq("dono", adm).eq("estado", "pronta");
    const nada = (v: unknown) => (Array.isArray(v) ? v.length === 0 : !v);
    const livres = ((data ?? []) as unknown as Record<"post_images" | "stories" | "lives", unknown>[]).filter((m) => nada(m.post_images) && nada(m.stories) && nada(m.lives));
    if (livres.length !== midias.length) return { erro: ANEXO };
  }
  const { data: post, error } = await sb.from("posts").insert({ autor: ela.id, espaco: "forum", tipo: d.tipo, temas: d.temas ?? [], texto: d.texto }).select("id").single<{ id: string }>();
  if (error || !post) return { erro: NAO_DEU };
  const dela: string[] = [];
  try {
    const linhas = [];
    for (const [ordem, a] of d.anexos.entries()) {
      if ("foto" in a) {
        const path = `${ela.id}/${a.foto.slice(a.foto.indexOf("/") + 1)}`;
        const { error: e } = await sb.storage.from("fotos").move(a.foto, path);
        if (e) throw e;
        dela.push(path);
        linhas.push({ post_id: post.id, autor: ela.id, ordem, path, proporcao: a.proporcao, midia_id: null });
      } else {
        await moverMidia(adm, ela.id, a.midia);
        const { error: e } = await sb.from("midias").update({ dono: ela.id }).eq("id", a.midia).eq("dono", adm);
        if (e) { await moverMidia(ela.id, adm, a.midia); throw e; }
        linhas.push({ post_id: post.id, autor: ela.id, ordem, path: `${ela.id}/midia-${a.midia}`, proporcao: null, midia_id: a.midia });
      }
    }
    if (linhas.length) {
      const { error: e } = await sb.from("post_images").insert(linhas);
      if (e) throw e;
    }
  } catch (e) {
    console.error("Publicar como Nefertite:", e instanceof Error ? e.message : "falha nos anexos");
    // Sem os anexos não é a publicação que o ADM quis. As mídias soltas, a faxina de cada dia recolhe.
    await sb.from("posts").delete().eq("id", post.id);
    if (dela.length) await sb.storage.from("fotos").remove(dela);
    return { erro: ANEXO };
  }
  return { id: post.id };
}
