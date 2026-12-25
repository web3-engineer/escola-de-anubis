import { expect, it } from "vitest";
import { rotaPublica } from "./rotasPublicas";

it("recuperar o acesso é público (quem esqueceu a senha não está logado)", () => {
  expect(rotaPublica("/rito/recuperar")).toBe(true);
});

it("portal, entrada e credencial são públicos; cron também", () => {
  for (const c of ["/", "/rito", "/rito/entrar", "/rito/convite", "/rito/credencial", "/offline", "/sw-desligar", "/api/cron/avisos"]) {
    expect(rotaPublica(c)).toBe(true);
  }
});

it("caminho exato: etapas logadas e outras rotas exigem sessão", () => {
  for (const c of ["/rito/frase", "/rito/nascimento", "/rito/recuperar/x", "/conta", "/templo", "/api/versao2", "/admin"]) {
    expect(rotaPublica(c)).toBe(false);
  }
});

it("o link público dos afiliados abre sem sessão; a aba do programa não", () => {
  expect(rotaPublica("/a/ABCDEFGH/JKLMNPQR")).toBe(true);
  expect(rotaPublica("/afiliados")).toBe(false);
  expect(rotaPublica("/a")).toBe(false);
});

it("o que se compartilha abre sem sessão; o livro inteiro, a voz e os livros da pessoa não", () => {
  for (const c of ["/terra", "/livros", "/livros/kybalion", "/api/ressonancia", "/api/ressonancia/quadro", "/api/ressonancia/faixa/5943210"]) expect(rotaPublica(c), c).toBe(true);
  for (const c of ["/ressonancia", "/biblioteca", "/biblioteca/textos/kybalion", "/biblioteca/textos/kybalion/1", "/livros/kybalion/2", "/api/voz/kybalion/I-1", "/api/ressonancia/faixa/../x"]) expect(rotaPublica(c), c).toBe(false);
});
