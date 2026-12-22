import { createHash } from "node:crypto";

// Toda conversa com a API de afiliados da Shopee passa por aqui.
// Campos e operações vêm de fontes de terceiros; conferir na documentação oficial do portal
// (affiliate.shopee.com.br) assim que houver acesso, e ajustar só este arquivo e os exemplos.

export const URL_SHOPEE = "https://open-api.affiliate.shopee.com.br/graphql";

export type CredenciaisShopee = { appId: string; segredo: string };

export function credenciaisShopee(env: Record<string, string | undefined> = process.env): CredenciaisShopee | null {
  const appId = env.SHOPEE_APP_ID?.trim();
  const segredo = env.SHOPEE_SECRET?.trim();
  return appId && segredo ? { appId, segredo } : null;
}

export function assinatura(appId: string, timestamp: number, corpo: string, segredo: string): string {
  return createHash("sha256").update(`${appId}${timestamp}${corpo}${segredo}`).digest("hex");
}

export class ErroShopee extends Error {
  codigo?: number;
  constructor(mensagem: string, codigo?: number) {
    super(mensagem);
    this.name = "ErroShopee";
    this.codigo = codigo;
  }
}

export type ConversaoShopee = {
  conversionId: string;
  purchaseTime: number;
  utmContent: string | null;
  totalCommission: string;
  netCommission: string;
  orders: {
    orderId: string;
    orderStatus: string;
    items: { itemId: string; itemName: string; itemTotalCommission: string; refundAmount: string; fraudStatus: string }[];
  }[];
};

export type ClienteShopee = {
  gerarLinkCurto(origem: string, subIds: string[]): Promise<string>;
  conversoes(inicio: Date, fim: Date): Promise<ConversaoShopee[]>;
};

// Os argumentos vão escritos na própria consulta: textos com JSON.stringify (válido como texto GraphQL), números inteiros.
const LINK_CURTO = (origem: string, subIds: string[]) =>
  `mutation { generateShortLink(input: { originUrl: ${JSON.stringify(origem)}, subIds: ${JSON.stringify(subIds)} }) { shortLink } }`;

const CONVERSOES = (inicio: number, fim: number, scrollId: string | null) =>
  `query { conversionReport(purchaseTimeStart: ${inicio}, purchaseTimeEnd: ${fim}, limit: 500${
    scrollId ? `, scrollId: ${JSON.stringify(scrollId)}` : ""
  }) { nodes { conversionId purchaseTime utmContent totalCommission netCommission orders { orderId orderStatus items { itemId itemName itemTotalCommission refundAmount fraudStatus } } } pageInfo { hasNextPage scrollId } } }`;

const PAGINAS_MAX = 200;

type Bruto = Record<string, unknown>;
const texto = (v: unknown) => (v === null || v === undefined ? "" : String(v));

function normalizarConversao(n: Bruto): ConversaoShopee {
  const pedidos = Array.isArray(n.orders) ? (n.orders as Bruto[]) : [];
  return {
    conversionId: texto(n.conversionId),
    purchaseTime: Number(n.purchaseTime) || 0,
    utmContent: n.utmContent === null || n.utmContent === undefined ? null : String(n.utmContent),
    totalCommission: texto(n.totalCommission),
    netCommission: texto(n.netCommission),
    orders: pedidos.map((o) => ({
      orderId: texto(o.orderId),
      orderStatus: texto(o.orderStatus),
      items: (Array.isArray(o.items) ? (o.items as Bruto[]) : []).map((i) => ({
        itemId: texto(i.itemId),
        itemName: texto(i.itemName),
        itemTotalCommission: texto(i.itemTotalCommission),
        refundAmount: texto(i.refundAmount),
        fraudStatus: texto(i.fraudStatus),
      })),
    })),
  };
}

export function criarClienteShopee(
  cred: CredenciaisShopee,
  opcoes: { fetch?: typeof fetch; url?: string; agora?: () => number } = {},
): ClienteShopee {
  const f = opcoes.fetch ?? fetch;
  const agora = opcoes.agora ?? Date.now;
  const url =
    opcoes.url ?? (process.env.NODE_ENV !== "production" && process.env.SHOPEE_API_URL) ?? URL_SHOPEE;
  const destino = url || URL_SHOPEE;

  async function chamar(query: string): Promise<Bruto> {
    const corpo = JSON.stringify({ query });
    const ts = Math.floor(agora() / 1000);
    let r: Response;
    try {
      r = await f(destino, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `SHA256 Credential=${cred.appId}, Timestamp=${ts}, Signature=${assinatura(cred.appId, ts, corpo, cred.segredo)}`,
        },
        body: corpo,
        signal: AbortSignal.timeout(15000),
      });
    } catch (e) {
      throw new ErroShopee(`Sem resposta da Shopee: ${e instanceof Error ? e.message : String(e)}`);
    }
    if (r.status !== 200) throw new ErroShopee(`A Shopee respondeu ${r.status}.`);
    let json: { data?: Bruto | null; errors?: { message?: string; extensions?: { code?: number; message?: string } }[] };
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
      const link = (data.generateShortLink as Bruto | undefined)?.shortLink;
      if (typeof link !== "string" || !link) throw new ErroShopee("A Shopee não devolveu o link.");
      return link;
    },
    async conversoes(inicio, fim) {
      const a = Math.floor(inicio.getTime() / 1000);
      const b = Math.floor(fim.getTime() / 1000);
      const todas: ConversaoShopee[] = [];
      let scrollId: string | null = null;
      for (let pagina = 0; pagina < PAGINAS_MAX; pagina++) {
        const data = await chamar(CONVERSOES(a, b, scrollId));
        const rel = data.conversionReport as Bruto | undefined;
        if (!rel) throw new ErroShopee("Resposta da Shopee sem o relatório.");
        const nodes = Array.isArray(rel.nodes) ? (rel.nodes as Bruto[]) : [];
        todas.push(...nodes.map(normalizarConversao));
        const info = (rel.pageInfo ?? {}) as Bruto;
        const proximo = typeof info.scrollId === "string" ? info.scrollId : "";
        if (!info.hasNextPage || !proximo) return todas;
        scrollId = proximo;
      }
      throw new ErroShopee("Páginas demais no relatório da Shopee.");
    },
  };
}
