import { describe, expect, it } from "vitest";
import { idYoutube, lerFeed, tituloLimpo } from "./youtube";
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
  it("limpa o título para a lista: tira hashtags, @canal, chamadas de inscrição e símbolos soltos", () => {
    expect(tituloLimpo("@E.Anubis  // inscreva-se  _              #fy #tarot #viral")).toBe("Vídeo do canal");
    expect(tituloLimpo("#fy")).toBe("Vídeo do canal");
    expect(tituloLimpo("#fy #tarot #butifyoucloseyoureyes")).toBe("Vídeo do canal");
    expect(tituloLimpo("Inscreva-se em nosso canal @E.Anubis #glândulapineal")).toBe("Vídeo do canal");
    expect(tituloLimpo("Sagitário a espiritualidade quer falar com você algo muito importante hoje!")).toBe("Sagitário a espiritualidade quer falar com você algo muito importante hoje!");
    expect(tituloLimpo("A Grande Obra - Cap I #alquimia")).toBe("A Grande Obra - Cap I");
    expect(tituloLimpo("Quem te subestimou ainda não percebeu... A VERDADE QUE FALTAVA parte 2 #fyp")).toBe("Quem te subestimou ainda não percebeu... A VERDADE QUE FALTAVA parte 2");
  });
});
