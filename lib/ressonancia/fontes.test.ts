import { mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { arquivoFaixa, faxinaRessonancia, gravarAgora, lerAgora, prepararPastas } from "./disco";
import { fimDaJanela, lerRaios, medirHora, parecidas } from "./fontes";

afterEach(() => vi.unstubAllGlobals());

it("lê o fim da janela no nome do arquivo do satélite", () => {
  expect(fimDaJanela("GLM-L2-LCFA/2026/358/22/OR_GLM-L2-LCFA_G19_s20263582252400_e20263582253000_c20263582253018.nc")?.toISOString()).toBe("2026-12-24T22:53:00.000Z");
  expect(fimDaJanela("outra-coisa")).toBeNull();
});

it("procura a mesma hora do ano passado antes dos dias vizinhos", () => {
  const p = parecidas(new Date("2026-12-24T21:00:00Z")).map((d) => d.toISOString().slice(0, 13));
  expect(p.slice(0, 3)).toEqual(["2025-12-24T21", "2025-12-25T21", "2025-12-23T21"]);
});

it("pergunta primeiro pela hora de agora e, com a rede fora, não percorre os anos", async () => {
  const pedidas: string[] = [];
  await expect(medirHora(new Date("2026-12-24T21:00:00Z"), { buscar: async (d) => { pedidas.push(d.toISOString()); throw new Error("rede"); } })).rejects.toThrow("rede");
  expect(pedidas).toEqual(["2026-12-24T21:00:00.000Z"]);
});

it("sem nada guardado, diz que não há medida", async () => {
  expect(await medirHora(new Date("2026-12-24T21:00:00Z"), { buscar: async () => null })).toBeNull();
});

it("arquivo velho do satélite não passa por agora, e falha dos dois satélites é falha", async () => {
  const lista = "<Key>OR_GLM-L2-LCFA_G19_s20263582000000_e20263582000200_c20263582000210.nc</Key>";
  vi.stubGlobal("fetch", vi.fn(async () => new Response(lista)));
  expect(await lerRaios(new Date("2026-12-24T22:00:00Z"))).toBeNull();
  vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 500 })));
  await expect(lerRaios()).rejects.toThrow("500");
});

it("guarda a leitura e tira só as músicas que já saíram da lista", async () => {
  const antes = process.env.MIDIAS_DIR;
  const dir = (process.env.MIDIAS_DIR = await mkdtemp(path.join(tmpdir(), "terra-")));
  try {
    expect(await lerAgora()).toBeNull();
    await prepararPastas();
    await gravarAgora({ em: "x", raios: null, medidas: [], faixas: [] });
    expect((await lerAgora())?.em).toBe("x");
    for (const id of [80, 95, 100]) for (const b of [false, true]) await writeFile(arquivoFaixa(id, b), "");
    await faxinaRessonancia([]);
    expect(await readdir(path.dirname(arquivoFaixa(1)))).toHaveLength(6);
    await faxinaRessonancia([100, 99]);
    expect((await readdir(path.dirname(arquivoFaixa(1)))).sort()).toEqual(["100-baixo.m4a", "100.m4a", "95-baixo.m4a", "95.m4a"]);
  } finally {
    if (antes === undefined) delete process.env.MIDIAS_DIR;
    else process.env.MIDIAS_DIR = antes;
    await rm(dir, { recursive: true });
  }
});
