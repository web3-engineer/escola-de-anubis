import { afterEach, describe, expect, it, vi } from "vitest";
import { buscarCidade } from "./buscarCidade";

afterEach(() => vi.restoreAllMocks());

describe("buscarCidade", () => {
  it("converte a resposta do Open-Meteo", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            { name: "Baturité", admin1: "Ceará", country: "Brasil", country_code: "BR", latitude: -4.328, longitude: -38.884, timezone: "America/Fortaleza" },
          ],
        }),
      ),
    );
    const r = await buscarCidade("Baturité");
    expect(r).toEqual([{ nome: "Baturité", regiao: "Ceará", pais: "Brasil", lat: -4.328, lon: -38.884, fusoIana: "America/Fortaleza" }]);
    const url = String(vi.mocked(fetch).mock.calls[0][0]);
    expect(url).toContain("language=pt");
    expect(url).toContain("name=Baturit%C3%A9");
  });
  it("consulta curta ou sem resultados devolve lista vazia", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({})));
    expect(await buscarCidade("a")).toEqual([]);
    expect(await buscarCidade("Lugar Nenhum")).toEqual([]);
  });
});
