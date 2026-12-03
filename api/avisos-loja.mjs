// jobs/avisos-loja.ts
import { handleSchedule } from "@vercel/schedules";
import { createClient } from "@supabase/supabase-js";
import { DateTime as DateTime3 } from "luxon";

// lib/avisos/loja.ts
import { DateTime as DateTime2 } from "luxon";

// lib/avisos/decidir.ts
import { DateTime } from "luxon";
var minutos = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
function emSilencio(hhmm, inicio, fim) {
  const m = minutos(hhmm);
  const a = minutos(inicio);
  const b = minutos(fim);
  return a <= b ? m >= a && m < b : m >= a || m < b;
}

// lib/avisos/loja.ts
function hash(s) {
  let n = 2166136261;
  for (const c of s) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return n >>> 0;
}
function recomendarProduto(agora, p, publicados) {
  if (!p.ativo || p.pushHoje) return null;
  const local = DateTime2.fromJSDate(agora).setZone(p.fuso);
  if (!local.isValid || local.hour < 15 || local.hour >= 18 || emSilencio(local.toFormat("HH:mm"), p.inicio, p.fim)) return null;
  if (local.weekday !== 1 + hash(p.userId) % 7) return null;
  if (p.ultimoAviso && agora.getTime() - Date.parse(p.ultimoAviso) < 6 * 24 * 60 * 60 * 1e3) return null;
  const produtos = [...publicados].sort((a, b) => a.id.localeCompare(b.id));
  if (!produtos.length) return null;
  const semana = `${local.weekYear}-${local.weekNumber}`;
  const produto = produtos[hash(`${p.userId}:${semana}`) % produtos.length];
  const mensagens = [
    `Um objeto para acompanhar sua jornada: conhe\xE7a ${produto.nome}.`,
    `Entre s\xEDmbolos e descobertas, ${produto.nome} espera na loja.`,
    `Uma descoberta para o seu caminho: veja ${produto.nome}.`
  ];
  return { tipo: "loja", titulo: "Uma descoberta no Templo \u2727", corpo: mensagens[hash(`${semana}:${p.userId}:texto`) % mensagens.length], href: `/loja?produto=${encodeURIComponent(produto.id)}`, dia: local.toISODate() };
}

// lib/avisos/validar.ts
import { z } from "zod";
var HOSTS_PUSH = ["fcm.googleapis.com", "updates.push.services.mozilla.com", "web.push.apple.com", "*.push.apple.com", "*.notify.windows.com"];
function endpointPermitido(endpoint) {
  let url;
  try {
    url = new URL(endpoint);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" || url.port !== "" || url.username !== "" || url.password !== "") return false;
  const host = url.hostname.toLowerCase();
  return HOSTS_PUSH.some((h) => h.startsWith("*.") ? host.endsWith(h.slice(1)) && host.length > h.length - 1 : host === h);
}
var EsquemaInscricao = z.object({
  endpoint: z.string().max(2048).refine(endpointPermitido, "Endpoint de push n\xE3o reconhecido."),
  p256dh: z.string().min(1).max(256),
  auth: z.string().min(1).max(128)
});

// lib/avisos/enviar.ts
var MAX_FALHAS = 3;
async function enviarPush(inscricoes, aviso, enviar) {
  const payload = JSON.stringify({ titulo: aviso.titulo, corpo: aviso.corpo, href: aviso.href });
  const r = { ok: [], removidas: [], falhou: [] };
  await Promise.all(
    inscricoes.map(async (i) => {
      try {
        await enviar(i, payload);
        r.ok.push(i.id);
      } catch (e) {
        const status = e.statusCode;
        if (status === 404 || status === 410 || i.falhas + 1 >= MAX_FALHAS) r.removidas.push(i.id);
        else r.falhou.push(i.id);
      }
    })
  );
  return r;
}
function enviadorWebPush() {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  const assunto = process.env.VAPID_SUBJECT;
  if (!publica || !privada || !assunto) throw new Error("Push n\xE3o configurado: defina NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT.");
  return async (i, payload) => {
    if (!endpointPermitido(i.endpoint)) throw Object.assign(new Error("Endpoint de push fora da lista permitida."), { statusCode: 410 });
    const webpush = await import("web-push");
    webpush.setVapidDetails(assunto, publica, privada);
    await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, payload, { TTL: 3600, urgency: "low" });
  };
}

// jobs/avisos-loja.ts
var POST = handleSchedule(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Banco de avisos n\xE3o configurado");
  const sb = createClient(url, chave, { auth: { persistSession: false } });
  const agora = /* @__PURE__ */ new Date();
  const { data: catalogo, error: erroCatalogo } = await sb.from("loja_produtos").select("id, legado_id, nome, imagens").eq("publicado", true);
  if (erroCatalogo) throw erroCatalogo;
  const publicados = (catalogo ?? []).filter((p) => p.imagens.length > 0).map((p) => ({ id: p.legado_id ?? p.id, nome: p.nome }));
  if (!publicados.length) {
    console.info("Ciclo de sugest\xF5es: nenhum produto publicado");
    return;
  }
  let enviados = 0;
  for (let offset = 0; ; offset += 200) {
    const { data: linhas, error } = await sb.from("notificacao_preferencias").select("user_id, fuso_iana, silencio_inicio, silencio_fim").eq("loja_ativo", true).order("user_id").range(offset, offset + 199);
    if (error) throw error;
    const prefs = linhas ?? [];
    if (!prefs.length) break;
    const ids = prefs.map((p) => p.user_id);
    const [usuarios, historico, inscricoes] = await Promise.all([
      sb.from("profiles").select("id, suspenso").in("id", ids),
      sb.from("notificacoes").select("user_id, tipo, criada_em, push_em").in("user_id", ids).gte("criada_em", new Date(agora.getTime() - 8 * 864e5).toISOString()),
      sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas").in("user_id", ids)
    ]);
    for (const r of [usuarios, historico, inscricoes]) if (r.error) throw r.error;
    const permitidos = new Set((usuarios.data ?? []).filter((u) => !u.suspenso).map((u) => u.id));
    const avisos = historico.data ?? [];
    const inscritos = inscricoes.data ?? [];
    for (const p of prefs) {
      if (!permitidos.has(p.user_id)) continue;
      try {
        const local = DateTime3.fromJSDate(agora).setZone(p.fuso_iana);
        if (!local.isValid) continue;
        const meus = avisos.filter((a) => a.user_id === p.user_id);
        const ultimo = meus.filter((a) => a.tipo === "loja").sort((a, b) => b.criada_em.localeCompare(a.criada_em))[0];
        const pushHoje = meus.some((a) => a.push_em && DateTime3.fromISO(a.push_em).setZone(p.fuso_iana).hasSame(local, "day"));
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
      } catch (e) {
        console.error("Falha em sugest\xE3o da loja:", e instanceof Error ? e.message : "erro de banco");
      }
    }
    if (prefs.length < 200) break;
  }
  console.info("Ciclo de sugest\xF5es conclu\xEDdo", { enviados });
});
export {
  POST
};
