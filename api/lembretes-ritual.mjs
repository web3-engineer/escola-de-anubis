// jobs/lembretes-ritual.ts
import { handleSchedule } from "@vercel/schedules";

// lib/ritual/dia.ts
import { DateTime } from "luxon";
function fusoValido(fuso) {
  if (!/^[A-Za-z0-9_+/-]{1,64}$/.test(fuso)) return false;
  return DateTime.now().setZone(fuso).isValid;
}
function diaLocal(agora, fusoIana) {
  const dt = DateTime.fromJSDate(agora).setZone(fusoIana);
  if (!dt.isValid) throw new Error(`Fuso inv\xE1lido: ${fusoIana}`);
  return dt.toISODate();
}

// lib/avisos/decidir.ts
import { DateTime as DateTime2 } from "luxon";
var JANELA_MIN = 15;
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
function decidirAvisos(e) {
  const local = DateTime2.fromJSDate(e.agora).setZone(e.prefs.fusoIana);
  const hhmm = local.toFormat("HH:mm");
  const dia = local.toISODate();
  const inicioJanela = minutos(e.prefs.lembreteHora);
  const naJanela = minutos(hhmm) >= inicioJanela && minutos(hhmm) < inicioJanela + JANELA_MIN;
  if (!naJanela || emSilencio(hhmm, e.prefs.silencioInicio, e.prefs.silencioFim)) return [];
  const avisos = [];
  if (e.prefs.ceuAtivo && e.eventoCeuHoje && !e.jaAvisadoHoje.ceu) {
    avisos.push({ tipo: "ceu", titulo: "Escola de An\xFAbis", corpo: e.eventoCeuHoje.texto, href: "/ritual", dia });
  }
  if (e.prefs.lembreteAtivo && !e.temTiragemHoje && !e.jaAvisadoHoje.ritual) {
    const corpo = e.temPesagemHoje ? "Seu ritual de hoje est\xE1 pronto." : "Seu ritual e sua pesagem de hoje est\xE3o prontos.";
    avisos.push({ tipo: "ritual", titulo: "Escola de An\xFAbis", corpo, href: "/ritual", dia });
  }
  if (e.prefs.lembreteAtivo && e.temTiragemHoje && !e.temPesagemHoje && !e.jaAvisadoHoje.balanca) {
    avisos.push({ tipo: "balanca", titulo: "Escola de An\xFAbis", corpo: "A balan\xE7a espera o seu cora\xE7\xE3o.", href: "/balanca", dia });
  }
  let pushLivre = e.temPush && !e.jaAvisadoHoje.pushHoje;
  return avisos.map((a) => {
    const push = pushLivre;
    pushLivre = false;
    return { ...a, push };
  });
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

// lib/avisos/ciclo.ts
async function executarCiclo(agora, deps) {
  let avisos = 0;
  let pushes = 0;
  for (const c of await deps.listarCandidatos(agora)) {
    try {
      const decididos = decidirAvisos({
        agora,
        prefs: c.prefs,
        temTiragemHoje: c.temTiragemHoje,
        temPesagemHoje: c.temPesagemHoje,
        temPush: c.inscricoes.length > 0,
        jaAvisadoHoje: c.jaAvisadoHoje,
        eventoCeuHoje: null
      });
      for (const a of decididos) {
        if (!await deps.gravarAviso(c.userId, a)) continue;
        avisos += 1;
        if (!a.push) continue;
        const r = await enviarPush(c.inscricoes, a, deps.enviar);
        await deps.aplicarEnvio(r);
        if (r.ok.length > 0) {
          await deps.marcarPush(c.userId, a);
          pushes += 1;
        }
      }
    } catch (e) {
      console.error("ciclo de avisos: falha ao processar uma pessoa:", e instanceof Error ? e.message : e);
    }
  }
  return { avisos, pushes };
}
function excluirSuspensos(prefs, suspensos) {
  const fora = new Set(suspensos);
  return prefs.filter((p) => !fora.has(p.user_id));
}
var INTERVALO_MS = 18 * 3600 * 1e3;
var INTERVALO_PESAGEM_MS = 12 * 3600 * 1e3;
function montarCandidato(agora, p, inscricoes, avisos, tiragens, pesagens) {
  const hoje = diaLocal(agora, p.fuso_iana);
  const meus = avisos.filter((a) => a.user_id === p.user_id && a.dia === hoje);
  return {
    userId: p.user_id,
    prefs: {
      lembreteAtivo: p.lembrete_ativo,
      lembreteHora: p.lembrete_hora,
      silencioInicio: p.silencio_inicio,
      silencioFim: p.silencio_fim,
      ceuAtivo: p.ceu_ativo,
      fusoIana: p.fuso_iana
    },
    // "Sem ritual disponível": já tirou hoje OU ainda está dentro das 18 horas (a tiragem de 23:00 não pode ser lembrada às 09:00).
    temTiragemHoje: tiragens.some((t) => t.user_id === p.user_id && (t.dia === hoje || agora.getTime() - new Date(t.criado_em).getTime() < INTERVALO_MS)),
    // `dia` da pesagem já é a data local de quem pesou. Dentro das 12 horas a balança ainda está fechada: quem pesou
    // às 23:00 não é chamado às 09:00 para uma pesagem que o banco recusaria.
    temPesagemHoje: pesagens.some((x) => x.user_id === p.user_id && (x.dia === hoje || agora.getTime() - Date.parse(x.criado_em) < INTERVALO_PESAGEM_MS)),
    jaAvisadoHoje: {
      ritual: meus.some((a) => a.tipo === "ritual"),
      ceu: meus.some((a) => a.tipo === "ceu"),
      balanca: meus.some((a) => a.tipo === "balanca"),
      pushHoje: meus.some((a) => a.push_em !== null)
    },
    inscricoes: inscricoes.filter((i) => i.user_id === p.user_id).map(({ id, endpoint, p256dh, auth, falhas }) => ({ id, endpoint, p256dh, auth, falhas }))
  };
}

// lib/supabase/admin.ts
import { createClient } from "@supabase/supabase-js";
function criarClienteAdmin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
}

// lib/avisos/ciclo.supabase.ts
function criarDepsSupabase() {
  const sb = criarClienteAdmin();
  const agoraISO = () => (/* @__PURE__ */ new Date()).toISOString();
  return {
    async listarCandidatos(agora) {
      const { data, error } = await sb.from("notificacao_preferencias").select("user_id, fuso_iana, lembrete_ativo, lembrete_hora, silencio_inicio, silencio_fim, ceu_ativo").or("lembrete_ativo.eq.true,ceu_ativo.eq.true");
      if (error) throw error;
      const validas = (data ?? []).filter((p) => fusoValido(p.fuso_iana));
      if (validas.length === 0) return [];
      const { data: suspensos, error: erroSusp } = await sb.from("profiles").select("id").in("id", validas.map((p) => p.user_id)).eq("suspenso", true);
      if (erroSusp) throw erroSusp;
      const prefs = excluirSuspensos(validas, (suspensos ?? []).map((l) => l.id));
      if (prefs.length === 0) return [];
      const ids = prefs.map((p) => p.user_id);
      const dias = [...new Set(prefs.map((p) => diaLocal(agora, p.fuso_iana)))];
      const [insc, avisos, tiragens, pesagens] = await Promise.all([
        sb.from("push_inscricoes").select("id, user_id, endpoint, p256dh, auth, falhas").in("user_id", ids),
        sb.from("notificacoes").select("user_id, tipo, dia, push_em").in("user_id", ids).in("dia", dias),
        // Últimas 48 h: cobre o "dia de hoje" de qualquer fuso e a regra das 18 horas.
        sb.from("ritual_tiragens").select("user_id, dia, criado_em").in("user_id", ids).gte("criado_em", new Date(agora.getTime() - 48 * 3600 * 1e3).toISOString()),
        sb.from("pesagens").select("user_id, dia, criado_em").in("user_id", ids).gte("criado_em", new Date(agora.getTime() - 48 * 3600 * 1e3).toISOString())
      ]);
      for (const r of [insc, avisos, tiragens, pesagens]) if (r.error) throw r.error;
      return prefs.map((p) => montarCandidato(agora, p, insc.data ?? [], avisos.data ?? [], tiragens.data ?? [], pesagens.data ?? []));
    },
    async gravarAviso(userId, a) {
      const { error } = await sb.from("notificacoes").insert({ user_id: userId, tipo: a.tipo, titulo: a.titulo, corpo: a.corpo, href: a.href, dia: a.dia });
      if (!error) return true;
      if (error.code === "23505") return false;
      throw error;
    },
    async marcarPush(userId, a) {
      await sb.from("notificacoes").update({ push_em: agoraISO() }).eq("user_id", userId).eq("tipo", a.tipo).eq("dia", a.dia);
    },
    async aplicarEnvio(r) {
      if (r.removidas.length) await sb.from("push_inscricoes").delete().in("id", r.removidas);
      if (r.ok.length) await sb.from("push_inscricoes").update({ falhas: 0, ultimo_envio_em: agoraISO() }).in("id", r.ok);
      if (r.falhou.length) {
        const { data } = await sb.from("push_inscricoes").select("id, falhas").in("id", r.falhou);
        for (const l of data ?? []) await sb.from("push_inscricoes").update({ falhas: l.falhas + 1 }).eq("id", l.id);
      }
    },
    // Criado sob demanda: um ciclo sem nenhuma inscrição não exige as chaves VAPID.
    enviar: (i, payload) => enviadorWebPush()(i, payload)
  };
}

// jobs/lembretes-ritual.ts
var POST = handleSchedule(async (meta) => {
  const resultado = await executarCiclo(/* @__PURE__ */ new Date(), criarDepsSupabase());
  console.info("Ciclo de lembretes do ritual conclu\xEDdo", { execucao: meta.executionId, ...resultado });
});
export {
  POST
};
