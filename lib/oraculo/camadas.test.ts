import { describe, expect, it } from "vitest";
import { separarCamadas } from "./camadas";

describe("separarCamadas", () => {
  it("separa as três seções", () => {
    const md = "## Antiga\nO Egito.\n\n## Recente\nUm relato.\n\n## Pessoal\nSua Lua.";
    expect(separarCamadas(md)).toEqual({ antiga: "O Egito.", recente: "Um relato.", pessoal: "Sua Lua." });
  });
  it("seção faltando fica vazia; aceita acento, caixa e ###", () => {
    expect(separarCamadas("### ANTIGA\nA.\n### pessoal\nP.")).toEqual({ antiga: "A.", recente: "", pessoal: "P." });
  });
  it("texto antes do primeiro cabeçalho entra na Antiga; sem cabeçalhos tudo vai para a Pessoal", () => {
    expect(separarCamadas("Abertura.\n## Antiga\nA.").antiga).toBe("Abertura.\n\nA.");
    expect(separarCamadas("Só uma conversa.")).toEqual({ antiga: "", recente: "", pessoal: "Só uma conversa." });
  });
});
