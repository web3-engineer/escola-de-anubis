import { createClient } from "@supabase/supabase-js";
import { DateTime } from "luxon";
import { recomendarProduto } from "../lib/avisos/loja.ts";
import { enviarPush, enviadorWebPush, type InscricaoPush } from "../lib/avisos/enviar.ts";

type Preferencia = { user_id: string; fuso_iana: string; silencio_inicio: string; silencio_fim: string };
type Aviso = { user_id: string; tipo: string; criada_em: string; push_em: string | null };
type Inscricao = InscricaoPush & { user_id: string };

/** Sugestões da loja, chamadas pelo agendador a cada 15 minutos. */
export async function sugestoesLoja(agora: Date) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Banco de avisos não configurado");
  const sb = createClient(url, chave, { auth: { persistSession: false } });
  const { data: catalogo, error: erroCatalogo } = await sb.from("loja_produtos").select("id, legado_id, nome, imagens").eq("publicado", true).is("vendedor", null);
  if (erroCatalogo) throw erroCatalogo;
  const publicados = ((catalogo ?? []) as { id: string; legado_id: string | null; nome: string; imagens: string[] }[])
    .filter((p) => p.imagens.length > 0)
    .map((p) => ({ id: p.legado_id ?? p.id, nome: p.nome }));
  if (!publicados.length) {
    console.info("Ciclo de sugestões: nenhum produto publicado");
    return;
  }
  let enviados = 0;
  // Paginação impede que a execução ignore membros ao crescer o número de inscritos.
  for (let offset = 0; ; offset += 200) {
    const { data: linhas, error } = await sb.from("notificacao_preferencias").select("user_id, fuso_iana, silencio_inicio, silencio_fim").eq("loja_ativo", true).order("user_id").range(offset, offset + 199);
    if (error) throw error;
    const prefs = (linhas ?? []) as Preferencia[];
    if (!prefs.length) break;
    const ids = prefs.map((p) => p.user_id);
    const [usuarios, historico, inscricoes] = await Promise.all([
      sb.from("profiles").select("id, suspenso").in("id", ids),
      sb.from("notificacoes").select("user_id, tipo, criada_em, push_em").in("user_id", ids).gte("criada_em", new Date(agora.getTime() - 8 * 86400000).toISOString()),
      sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas").in("user_id", ids),
    ]);
    for (const r of [usuarios, historico, inscricoes]) if (r.error) throw r.error;
    const permitidos = new Set(((usuarios.data ?? []) as { id: string; suspenso: boolean }[]).filter((u) => !u.suspenso).map((u) => u.id));
    const avisos = (historico.data ?? []) as Aviso[];
    const inscritos = (inscricoes.data ?? []) as Inscricao[];
    for (const p of prefs) {
      if (!permitidos.has(p.user_id)) continue;
      try {
        const local = DateTime.fromJSDate(agora).setZone(p.fuso_iana);
        if (!local.isValid) continue;
        const meus = avisos.filter((a) => a.user_id === p.user_id);
        const ultimo = meus.filter((a) => a.tipo === "loja").sort((a, b) => b.criada_em.localeCompare(a.criada_em))[0];
        const pushHoje = meus.some((a) => a.push_em && DateTime.fromISO(a.push_em).setZone(p.fuso_iana).hasSame(local, "day"));
        const sugestao = recomendarProduto(agora, { userId: p.user_id, fuso: p.fuso_iana, inicio: p.silencio_inicio, fim: p.silencio_fim, ativo: true, ultimoAviso: ultimo?.criada_em ?? null, pushHoje }, publicados);
        if (!sugestao) continue;
        const { error: gravar } = await sb.from("notificacoes").insert({ user_id: p.user_id, ...sugestao });
        if (gravar?.code === "23505") continue;
        if (gravar) throw gravar;
        const aparelhos = inscritos.filter((i) => i.user_id === p.user_id);
        if (!aparelhos.length) continue;
        const resultado = await enviarPush(aparelhos, sugestao, enviadorWebPush());
        if (resultado.removidas.length) await sb.from("push_inscricoes").delete().in("id", resultado.removidas);
        if (resultado.ok.length) {
          await sb.from("push_inscricoes").update({ falhas: 0, ultimo_envio_em: agora.toISOString() }).in("id", resultado.ok);
          await sb.from("notificacoes").update({ push_em: agora.toISOString() }).eq("user_id", p.user_id).eq("tipo", "loja").eq("dia", sugestao.dia);
          enviados++;
        }
        for (const id of resultado.falhou) {
          const i = aparelhos.find((a) => a.id === id);
          if (i) await sb.from("push_inscricoes").update({ falhas: i.falhas + 1 }).eq("id", id);
        }
      } catch (e) { console.error("Falha em sugestão da loja:", e instanceof Error ? e.message : "erro de banco"); }
    }
    if (prefs.length < 200) break;
  }
  console.info("Ciclo de sugestões concluído", { enviados });
}
