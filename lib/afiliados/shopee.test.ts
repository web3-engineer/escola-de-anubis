import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import erro from "./__exemplos__/erro.json";
import linkCurto from "./__exemplos__/link-curto.json";
import pagina1 from "./__exemplos__/conversoes-pagina1.json";
import pagina2 from "./__exemplos__/conversoes-pagina2.json";
import { ErroShopee, assinatura, credenciaisShopee, criarClienteShopee } from "./shopee";

type Chamada = { url: string; init: RequestInit };
function fetchFalso(respostas: { status?: number; corpo: unknown }[]) {
  const chamadas: Chamada[] = [];
  const f = (async (url: string, init: RequestInit) => {
    chamadas.push({ url, init });
    const r = respostas[chamadas.length - 1] ?? respostas[respostas.length - 1];
    return new Response(JSON.stringify(r.corpo), { status: r.status ?? 200, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
  return { f, chamadas };
}
const cred = { appId: "18300000001", segredo: "segredo-teste" };
const agora = () => 1765000000000;

describe("assinatura", () => {
  it("é o sha256 de appId + timestamp + corpo + segredo", () => {
    expect(assinatura("123", 1700000000, '{"query":"x"}', "seg")).toBe(
      createHash("sha256").update('1231700000000{"query":"x"}seg').digest("hex"),
    );
  });
});

describe("credenciaisShopee", () => {
  it("só existe com as duas variáveis", () => {
    expect(credenciaisShopee({})).toBeNull();
    expect(credenciaisShopee({ SHOPEE_APP_ID: "1" })).toBeNull();
    expect(credenciaisShopee({ SHOPEE_APP_ID: "1", SHOPEE_SECRET: "s" })).toEqual({ appId: "1", segredo: "s" });
  });
});

describe("criarClienteShopee", () => {
  it("gera o link curto com cabeçalho assinado e os subIds", async () => {
    const { f, chamadas } = fetchFalso([{ corpo: linkCurto }]);
    const cliente = criarClienteShopee(cred, { fetch: f, url: "https://shopee.teste/graphql", agora });
    const link = await cliente.gerarLinkCurto("https://shopee.com.br/product/1/2", ["ABCDEFGH", "JKLMNPQR"]);
    expect(link).toBe("https://s.shopee.com.br/7AbCdEfGh");
    const { url, init } = chamadas[0];
    expect(url).toBe("https://shopee.teste/graphql");
    expect(init.method).toBe("POST");
    const corpo = init.body as string;
    expect(corpo).toContain("generateShortLink");
    expect(corpo).toContain("https://shopee.com.br/product/1/2");
    expect(corpo).toContain('\\"ABCDEFGH\\"');
    const ts = 1765000000;
    expect((init.headers as Record<string, string>).Authorization).toBe(
      `SHA256 Credential=${cred.appId}, Timestamp=${ts}, Signature=${assinatura(cred.appId, ts, corpo, cred.segredo)}`,
    );
  });

  it("junta todas as páginas das conversões seguindo o scrollId", async () => {
    const { f, chamadas } = fetchFalso([{ corpo: pagina1 }, { corpo: pagina2 }]);
    const cliente = criarClienteShopee(cred, { fetch: f, url: "https://shopee.teste/graphql", agora });
    const lista = await cliente.conversoes(new Date("2026-09-09T00:00:00Z"), new Date("2026-12-08T00:00:00Z"));
    expect(chamadas).toHaveLength(2);
    expect(chamadas[0].init.body as string).toContain("conversionReport");
    expect(chamadas[0].init.body as string).toContain("limit: 500");
    expect(chamadas[0].init.body as string).not.toContain("scroll-pagina-2");
    expect(chamadas[1].init.body as string).toContain("scroll-pagina-2");
    expect(lista.map((c) => c.conversionId)).toEqual(["8812345678901", "8812345678902", "8812345678903"]);
    expect(lista[0].orders[0].items[0].itemId).toBe("22334455667");
  });

  it("resposta com errors vira ErroShopee", async () => {
    const { f } = fetchFalso([{ corpo: erro }]);
    const cliente = criarClienteShopee(cred, { fetch: f, url: "https://shopee.teste/graphql", agora });
    await expect(cliente.gerarLinkCurto("https://shopee.com.br/product/1/2", ["A"])).rejects.toBeInstanceOf(ErroShopee);
    await expect(cliente.gerarLinkCurto("https://shopee.com.br/product/1/2", ["A"])).rejects.toMatchObject({ codigo: 10020 });
  });

  it("HTTP diferente de 200 vira ErroShopee", async () => {
    const { f } = fetchFalso([{ status: 500, corpo: {} }]);
    const cliente = criarClienteShopee(cred, { fetch: f, url: "https://shopee.teste/graphql", agora });
    await expect(cliente.conversoes(new Date(), new Date())).rejects.toBeInstanceOf(ErroShopee);
  });
});
