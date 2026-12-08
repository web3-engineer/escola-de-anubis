// jobs/afiliados-vendas.ts
import { handleSchedule } from "@vercel/schedules";
import { createClient } from "@supabase/supabase-js";

// lib/afiliados/shopee.ts
import { createHash } from "node:crypto";
var URL_SHOPEE = "https://open-api.affiliate.shopee.com.br/graphql";
function credenciaisShopee(env = process.env) {
  const appId = env.SHOPEE_APP_ID?.trim();
  const segredo = env.SHOPEE_SECRET?.trim();
  return appId && segredo ? { appId, segredo } : null;
}
function assinatura(appId, timestamp, corpo, segredo) {
  return createHash("sha256").update(`${appId}${timestamp}${corpo}${segredo}`).digest("hex");
}
var ErroShopee = class extends Error {
  constructor(mensagem, codigo) {
    super(mensagem);
    this.name = "ErroShopee";
    this.codigo = codigo;
  }
};
var LINK_CURTO = (origem, subIds) => `mutation { generateShortLink(input: { originUrl: ${JSON.stringify(origem)}, subIds: ${JSON.stringify(subIds)} }) { shortLink } }`;
var CONVERSOES = (inicio, fim, scrollId) => `query { conversionReport(purchaseTimeStart: ${inicio}, purchaseTimeEnd: ${fim}, limit: 500${scrollId ? `, scrollId: ${JSON.stringify(scrollId)}` : ""}) { nodes { conversionId purchaseTime utmContent totalCommission netCommission orders { orderId orderStatus items { itemId itemName itemTotalCommission refundAmount fraudStatus } } } pageInfo { hasNextPage scrollId } } }`;
var PAGINAS_MAX = 200;
var texto = (v) => v === null || v === void 0 ? "" : String(v);
function normalizarConversao(n) {
  const pedidos = Array.isArray(n.orders) ? n.orders : [];
  return {
    conversionId: texto(n.conversionId),
    purchaseTime: Number(n.purchaseTime) || 0,
    utmContent: n.utmContent === null || n.utmContent === void 0 ? null : String(n.utmContent),
    totalCommission: texto(n.totalCommission),
    netCommission: texto(n.netCommission),
    orders: pedidos.map((o) => ({
      orderId: texto(o.orderId),
      orderStatus: texto(o.orderStatus),
      items: (Array.isArray(o.items) ? o.items : []).map((i) => ({
        itemId: texto(i.itemId),
        itemName: texto(i.itemName),
        itemTotalCommission: texto(i.itemTotalCommission),
        refundAmount: texto(i.refundAmount),
        fraudStatus: texto(i.fraudStatus)
      }))
    }))
  };
}
function criarClienteShopee(cred, opcoes = {}) {
  const f = opcoes.fetch ?? fetch;
  const agora = opcoes.agora ?? Date.now;
  const url = opcoes.url ?? (process.env.NODE_ENV !== "production" && process.env.SHOPEE_API_URL) ?? URL_SHOPEE;
  const destino = url || URL_SHOPEE;
  async function chamar(query) {
    const corpo = JSON.stringify({ query });
    const ts = Math.floor(agora() / 1e3);
    let r;
    try {
      r = await f(destino, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `SHA256 Credential=${cred.appId}, Timestamp=${ts}, Signature=${assinatura(cred.appId, ts, corpo, cred.segredo)}`
        },
        body: corpo,
        signal: AbortSignal.timeout(15e3)
      });
    } catch (e) {
      throw new ErroShopee(`Sem resposta da Shopee: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (r.status !== 200) throw new ErroShopee(`A Shopee respondeu ${r.status}.`);
    let json;
    try {
      json = await r.json();
    } catch {
      throw new ErroShopee("Resposta da Shopee em formato inesperado.");
    }
    if (json.errors?.length) {
      const e = json.errors[0];
      throw new ErroShopee(e.extensions?.message || e.message || "Erro da Shopee.", e.extensions?.code);
    }
    if (!json.data) throw new ErroShopee("Resposta da Shopee sem dados.");
    return json.data;
  }
  return {
    async gerarLinkCurto(origem, subIds) {
      const data = await chamar(LINK_CURTO(origem, subIds));
      const link = data.generateShortLink?.shortLink;
      if (typeof link !== "string" || !link) throw new ErroShopee("A Shopee n\xE3o devolveu o link.");
      return link;
    },
    async conversoes(inicio, fim) {
      const a = Math.floor(inicio.getTime() / 1e3);
      const b = Math.floor(fim.getTime() / 1e3);
      const todas = [];
      let scrollId = null;
      for (let pagina = 0; pagina < PAGINAS_MAX; pagina++) {
        const data = await chamar(CONVERSOES(a, b, scrollId));
        const rel = data.conversionReport;
        if (!rel) throw new ErroShopee("Resposta da Shopee sem o relat\xF3rio.");
        const nodes = Array.isArray(rel.nodes) ? rel.nodes : [];
        todas.push(...nodes.map(normalizarConversao));
        const info = rel.pageInfo ?? {};
        const proximo = typeof info.scrollId === "string" ? info.scrollId : "";
        if (!info.hasNextPage || !proximo) return todas;
        scrollId = proximo;
      }
      throw new ErroShopee("P\xE1ginas demais no relat\xF3rio da Shopee.");
    }
  };
}

// lib/afiliados/conversao.ts
var CODIGO_AFILIADO = /^[A-HJ-NP-Z2-9]{8}$/;
function lerUtm(utm) {
  if (!utm) return null;
  const partes = utm.split("-").filter(Boolean);
  const [codigo, ref] = partes;
  if (!codigo || !ref || !CODIGO_AFILIADO.test(codigo) || !CODIGO_AFILIADO.test(ref)) return null;
  return { codigo, ref };
}
function paraCentavos(v) {
  if (v === null || v === void 0) return 0;
  const s = String(v).trim();
  const m = /^(-?)(\d+)(?:\.(\d+))?$/.exec(s);
  if (!m) return 0;
  const [, sinal, inteiro, frac = ""] = m;
  const casas = frac.padEnd(3, "0");
  let centavos = Number(inteiro) * 100 + Number(casas.slice(0, 2));
  if (Number(casas[2]) >= 5) centavos += 1;
  return sinal ? -centavos : centavos;
}
function estadoDoItem(orderStatus, fraudStatus) {
  if (fraudStatus === "FRAUD" || orderStatus === "CANCELLED") return "cancelada";
  if (orderStatus === "COMPLETED") return "liberada";
  return "a_confirmar";
}
function itensDaConversao(c) {
  const utm = lerUtm(c.utmContent);
  if (!utm) return [];
  const total = paraCentavos(c.totalCommission);
  const liquida = paraCentavos(c.netCommission);
  const fator = total > 0 ? Math.min(1, Math.max(0, liquida / total)) : 1;
  const compra = new Date(c.purchaseTime * 1e3).toISOString();
  return c.orders.flatMap(
    (o) => o.items.map((i) => {
      const estado = estadoDoItem(o.orderStatus, i.fraudStatus);
      return {
        conversao_id: c.conversionId,
        pedido_id: o.orderId,
        item_id: i.itemId,
        item_nome: i.itemName,
        compra_em: compra,
        codigo: utm.codigo,
        ref: utm.ref,
        estado,
        motivo: i.fraudStatus === "FRAUD" ? "fraude" : o.orderStatus === "CANCELLED" ? "cancelado" : null,
        comissao_escola_centavos: Math.max(0, Math.round(paraCentavos(i.itemTotalCommission) * fator)),
        reembolso: paraCentavos(i.refundAmount) > 0
      };
    })
  );
}

// lib/afiliados/sincronizar.ts
var JANELA_DIAS = 90;
var LOTE = 200;
function bancoSupabase(sb) {
  return {
    async haAfiliados() {
      const { count, error } = await sb.from("afiliados").select("id", { count: "exact", head: true });
      if (error) throw error;
      return (count ?? 0) > 0;
    },
    async iniciar() {
      const { data, error } = await sb.from("afiliados_buscas").insert({}).select("id").single();
      if (error) throw error;
      return data.id;
    },
    async registrar(itens) {
      const { data, error } = await sb.rpc("afiliados_registrar_itens", { p_itens: itens });
      if (error) throw error;
      return Number(data) || 0;
    },
    async terminar(id, r) {
      const { error } = await sb.from("afiliados_buscas").update({ fim: (/* @__PURE__ */ new Date()).toISOString(), conversoes: r.conversoes, itens: r.itens, erro: r.erro?.slice(0, 500) ?? null }).eq("id", id);
      if (error) throw error;
    },
    async apagarVencidos() {
      const { data, error } = await sb.rpc("afiliados_apagar_dados_vencidos");
      if (error) throw error;
      return Number(data) || 0;
    }
  };
}
async function sincronizarVendas(d) {
  const { banco, shopee, agora } = d;
  let resultado = { conversoes: 0, itens: 0 };
  if (await banco.haAfiliados()) {
    const id = await banco.iniciar();
    if (!shopee) {
      resultado = { conversoes: 0, itens: 0, erro: "Credenciais da Shopee ausentes." };
    } else {
      try {
        const conversoes = await shopee.conversoes(new Date(agora.getTime() - JANELA_DIAS * 864e5), agora);
        const itens = conversoes.flatMap(itensDaConversao);
        for (let i = 0; i < itens.length; i += LOTE) await banco.registrar(itens.slice(i, i + LOTE));
        resultado = { conversoes: conversoes.length, itens: itens.length };
      } catch (e) {
        resultado = { conversoes: 0, itens: 0, erro: e instanceof Error ? e.message : String(e) };
      }
    }
    await banco.terminar(id, resultado);
  }
  await banco.apagarVencidos();
  return resultado;
}

// jobs/afiliados-vendas.ts
var POST = handleSchedule(async () => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Banco n\xE3o configurado");
  const sb = createClient(url, chave, { auth: { persistSession: false } });
  const cred = credenciaisShopee();
  const resultado = await sincronizarVendas({
    banco: bancoSupabase(sb),
    shopee: cred ? criarClienteShopee(cred) : null,
    agora: /* @__PURE__ */ new Date()
  });
  if (resultado.erro) console.error("Busca de vendas dos afiliados com erro:", resultado.erro);
  else console.info("Busca de vendas dos afiliados conclu\xEDda", resultado);
});
export {
  POST
};
