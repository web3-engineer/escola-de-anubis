import { describe, expect, it } from "vitest";
import { contextoPessoal, sistemaFixo } from "./prompt";

describe("contextoPessoal", () => {
  it("sem tiragem, o contexto não tem a seção do ritual", () => {
    expect(contextoPessoal("Iara", null, 1)).not.toContain("Tiragem de hoje");
    expect(contextoPessoal("Iara", null, 1, null)).not.toContain("Tiragem de hoje");
  });

  it("com tiragem, traz a carta e o céu do dia", () => {
    const t = contextoPessoal("Iara", null, 1, { titulo: "A Torre, invertida", ceu: "Lua cheia em Touro. O tema é firmeza." });
    expect(t).toContain("## Tiragem de hoje");
    expect(t).toContain("A Torre, invertida");
    expect(t).toContain("Lua cheia em Touro.");
  });

  it("a seção da tiragem vem depois da seção pessoal já existente", () => {
    const t = contextoPessoal("Iara", null, 3, { titulo: "O Louco", ceu: "x" });
    expect(t.indexOf("## Quem pergunta")).toBeLessThan(t.indexOf("## Tiragem de hoje"));
  });
});

describe("sistemaFixo", () => {
  it("manda tratar a tiragem como dada e não prever", () => {
    const s = sistemaFixo();
    expect(s).toContain("Tiragem de hoje");
    expect(s).toMatch(/não (afirme|diga) outra carta/i);
  });
});

describe("respostas úteis e transparentes", () => {
  it("responde diretamente, adapta a estrutura e não inventa informações", () => {
    const s = sistemaFixo();
    expect(s).toMatch(/responda diretamente/i);
    expect(s).toMatch(/não invent/i);
    expect(s).toMatch(/sem anunciar.*busca/i);
    expect(s).toMatch(/quando forem relevantes/i);
  });
});

describe("contexto astral fundamentado", () => {
  it("fornece graus, movimento, casas e aspectos apenas com hora conhecida", async () => {
    const { calcularMapa } = await import("@/lib/astro/mapa");
    const entrada = { data: "1990-07-14", hora: "08:15", lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" };
    const comHora = contextoPessoal("Iara", calcularMapa(entrada), 1);
    expect(comHora).toContain("Aspectos natais calculados");
    expect(comHora).toMatch(/Mercúrio: \d+°\d{2}′/);
    expect(comHora).toMatch(/(retrógrado|direto)/);
    const semHora = contextoPessoal("Iara", calcularMapa({ ...entrada, hora: null }), 1);
    expect(semHora).toMatch(/meio-dia.*aproxima/i);
    expect(semHora).toMatch(/Lua.*pode.*signo/i);
    expect(semHora).not.toContain("Aspectos natais calculados");
    expect(semHora).toMatch(/não afirme.*graus/i);
  });
  it("deixa claro o caráter simbólico e não define a Escola pela madrugada", () => {
    const s = sistemaFixo();
    expect(s).not.toContain("gente que acorda às três da manhã");
    expect(s).toMatch(/simbólic/i);
    expect(s).toMatch(/não invent/i);
  });
});

describe("céu atual", () => {
  it("envia o céu calculado mesmo sem tiragem e distingue o instante", async () => {
    const { contextoCeuAtual } = await import("./prompt");
    const texto = contextoCeuAtual({ lua: { signo: "touro", fase: "cheia" }, transito: { corpo: "marte", alvo: "sol", aspecto: "quadratura", orbe: 0.5 } }, new Date("2026-11-24T12:00:00Z"));
    expect(texto).toContain("2026-11-24T12:00:00.000Z");
    expect(texto).toContain("Marte quadratura Sol natal");
    expect(texto).toContain("0.50°");
  });
});
