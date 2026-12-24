import { expect, test } from "vitest";
import { escritoDe, legendaDe, lerLinks, montarUrl, redeDe } from "./links";

test("entende o que a pessoa escreve em cada rede", () => {
  const casos: [Parameters<typeof montarUrl>[0], string, string][] = [
    ["whatsapp", "(85) 99999-0000", "https://wa.me/5585999990000"],
    ["whatsapp", "+351 912 345 678", "https://wa.me/351912345678"],
    ["whatsapp", "5585999990000", "https://wa.me/5585999990000"],
    ["youtube", "@ANUBISTAROT", "https://www.youtube.com/@ANUBISTAROT"],
    ["youtube", "youtube.com/@x", "https://youtube.com/@x"],
    ["tiktok", "@_kerubim7", "https://www.tiktok.com/@_kerubim7"],
    ["tiktok", "maria.luz", "https://www.tiktok.com/@maria.luz"],
    ["instagram", "maria.luz", "https://www.instagram.com/maria.luz"],
    ["link", "www.site.com.br", "https://www.site.com.br/"],
    ["link", "https://a.com/b?c=1", "https://a.com/b?c=1"],
  ];
  for (const [rede, escrito, url] of casos) expect(montarUrl(rede, escrito)).toEqual({ url });
});

test("recusa o que não é um link de verdade, com a frase do que falta", () => {
  for (const [rede, t] of [["whatsapp", "99999"], ["link", "javascript:alert(1)"], ["link", "meu site"], ["link", "https://banco.com@golpe.com"], ["youtube", "https://golpe.com/youtube.com"], ["link", ""]] as const) expect(montarUrl(rede, t)).toHaveProperty("erro");
});

test("a rede sai do endereço, não do que a pessoa disse", () => {
  expect(redeDe("https://m.youtube.com/@x")).toBe("youtube");
  expect(redeDe("https://youtube.com.golpe.net/@x")).toBe("link");
  expect(redeDe("https://api.whatsapp.com/send?phone=1")).toBe("whatsapp");
});

test("o nome embaixo do ícone e a volta para a edição", () => {
  expect(legendaDe({ url: "https://www.tiktok.com/@_kerubim7" })).toBe("@_kerubim7");
  expect(legendaDe({ url: "https://wa.me/5585999990000", texto: "Agendamento" })).toBe("Agendamento");
  expect(legendaDe({ url: "https://www.site.com.br/a" })).toBe("site.com.br");
  for (const [rede, t] of [["whatsapp", "85 99999-0000"], ["tiktok", "@x.y"], ["youtube", "@canal"], ["whatsapp", "+351912345678"]] as const) {
    const r = montarUrl(rede, t);
    expect(escritoDe({ url: "url" in r ? r.url : "" })).toBe(t);
  }
});

test("o servidor confere tudo de novo", () => {
  expect(lerLinks([{ rede: "whatsapp", escrito: "85 99999-0000", texto: "  Agendar  consulta " }, { rede: "whatsapp", escrito: "85999990000" }])).toEqual({ links: [{ url: "https://wa.me/5585999990000", texto: "Agendar consulta" }] });
  expect(lerLinks(Array(9).fill({ rede: "link", escrito: "a.com" }))).toHaveProperty("erro");
  expect(lerLinks([{ rede: "orkut", escrito: "a.com" }])).toHaveProperty("erro");
  expect(lerLinks("x")).toHaveProperty("erro");
});
