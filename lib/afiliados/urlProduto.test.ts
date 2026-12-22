import { describe, expect, it } from "vitest";
import { ehLinkShopee, resolverUrlProduto, urlCanonica } from "./urlProduto";

describe("urlCanonica", () => {
  it("reconhece os dois formatos de produto", () => {
    expect(urlCanonica("https://shopee.com.br/Incenso-Nirvana-i.123456.789012?sp_atk=x")).toBe("https://shopee.com.br/product/123456/789012");
    expect(urlCanonica("https://www.shopee.com.br/product/123456/789012")).toBe("https://shopee.com.br/product/123456/789012");
    expect(urlCanonica("https://shopee.com.br/universal-link/product/123456/789012?x=1")).toBe("https://shopee.com.br/product/123456/789012");
  });
  it("recusa outros endereços", () => {
    expect(urlCanonica("https://exemplo.com/product/1/2")).toBeNull();
    expect(urlCanonica("https://s.shopee.com.br/abc")).toBeNull();
    expect(urlCanonica("não é url")).toBeNull();
  });
});

function redirecionador(cadeia: string[]) {
  return (async (url: string) => {
    const i = cadeia.indexOf(url);
    if (i < 0 || i === cadeia.length - 1) return new Response("ok", { status: 200 });
    return new Response(null, { status: 302, headers: { location: cadeia[i + 1] } });
  }) as unknown as typeof fetch;
}

describe("resolverUrlProduto", () => {
  it("devolve a canônica sem buscar nada", async () => {
    const f = (async () => {
      throw new Error("não devia buscar");
    }) as unknown as typeof fetch;
    expect(await resolverUrlProduto("https://shopee.com.br/x-i.1.2", f)).toBe("https://shopee.com.br/product/1/2");
  });
  it("segue o link curto até o produto", async () => {
    const f = redirecionador(["https://s.shopee.com.br/abc", "https://shopee.com.br/Incenso-i.123.456?a=1"]);
    expect(await resolverUrlProduto("https://s.shopee.com.br/abc", f)).toBe("https://shopee.com.br/product/123/456");
  });
  it("reconhece o destino real dos links da Loja (/opaanlp/)", async () => {
    const f = redirecionador(["https://s.shopee.com.br/9AQRzfMDCm", "https://shopee.com.br/opaanlp/1122981052/23693612773?utm_medium=affiliates"]);
    expect(await resolverUrlProduto("https://s.shopee.com.br/9AQRzfMDCm", f)).toBe("https://shopee.com.br/product/1122981052/23693612773");
  });
  it("aguenta três saltos", async () => {
    const f = redirecionador([
      "https://s.shopee.com.br/abc",
      "https://shopee.com.br/universal-link?x=1",
      "https://shopee.com.br/m/abc",
      "https://shopee.com.br/product/123/456",
    ]);
    expect(await resolverUrlProduto("https://s.shopee.com.br/abc", f)).toBe("https://shopee.com.br/product/123/456");
  });
  it("desiste depois de cinco saltos", async () => {
    const cadeia = [0, 1, 2, 3, 4, 5].map((n) => `https://shopee.com.br/m/${n}`);
    cadeia[0] = "https://s.shopee.com.br/abc";
    cadeia.push("https://shopee.com.br/product/123/456");
    expect(await resolverUrlProduto("https://s.shopee.com.br/abc", redirecionador(cadeia))).toBeNull();
  });
  it("não segue para fora da Shopee", async () => {
    const f = redirecionador(["https://s.shopee.com.br/abc", "https://golpe.com/product/1/2"]);
    expect(await resolverUrlProduto("https://s.shopee.com.br/abc", f)).toBeNull();
  });
  it("erro de rede vira null", async () => {
    const f = (async () => {
      throw new Error("rede");
    }) as unknown as typeof fetch;
    expect(await resolverUrlProduto("https://s.shopee.com.br/abc", f)).toBeNull();
  });
});

describe("ehLinkShopee", () => {
  it("só endereços https da Shopee do Brasil", () => {
    expect(ehLinkShopee("https://s.shopee.com.br/abc")).toBe(true);
    expect(ehLinkShopee("https://shopee.com.br/x-i.1.2")).toBe(true);
    expect(ehLinkShopee("https://shopee.com.br.golpe.com/x")).toBe(false);
    expect(ehLinkShopee("http://shopee.com.br/x")).toBe(false);
    expect(ehLinkShopee("https://outra.com.br/livro")).toBe(false);
    expect(ehLinkShopee("nada")).toBe(false);
  });
});
