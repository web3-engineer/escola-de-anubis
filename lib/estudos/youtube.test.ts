import { describe, expect, it } from "vitest";
import { idYoutube, lerFeed } from "./youtube";
describe("vídeos da Escola", () => {
  it("aceita URLs do YouTube e rejeita endereços enganosos", () => {
    expect(idYoutube("https://youtu.be/MLoESrGIPPQ?t=3")).toBe("MLoESrGIPPQ");
    expect(idYoutube("https://www.youtube.com/live/MLoESrGIPPQ")).toBe("MLoESrGIPPQ");
    expect(idYoutube("https://youtube.com.evil.test/watch?v=MLoESrGIPPQ")).toBeNull();
    expect(idYoutube("javascript:alert(1)")).toBeNull();
  });
  it("lê e valida os vídeos do feed", () => {
    const feed = '<feed><entry><yt:videoId>MLoESrGIPPQ</yt:videoId><title>Lua &amp; Sol</title><published>2026-11-26T00:00:00Z</published></entry><entry><yt:videoId>inválido</yt:videoId></entry></feed>';
    expect(lerFeed(feed)).toEqual([{ id: "MLoESrGIPPQ", titulo: "Lua & Sol", publicado: "2026-11-26T00:00:00Z" }]);
    expect(() => lerFeed("<feed>")).toThrow();
  });
});
