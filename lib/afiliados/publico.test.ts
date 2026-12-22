import { describe, expect, it } from "vitest";
import { destinoDoLink } from "./publico";

describe("destinoDoLink", () => {
  const produtoLink = "https://s.shopee.com.br/escola";
  it("leva ao link do membro só quando a compra credita", () => {
    expect(destinoDoLink({ produtoLink, linkCurto: "https://s.shopee.com.br/membro", creditavel: true })).toBe("https://s.shopee.com.br/membro");
    expect(destinoDoLink({ produtoLink, linkCurto: "https://s.shopee.com.br/membro", creditavel: false })).toBe(produtoLink);
    expect(destinoDoLink({ produtoLink, linkCurto: null, creditavel: true })).toBe(produtoLink);
  });
});
