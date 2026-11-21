import { describe, expect, it } from "vitest";
import type { Texto } from "./carregar";
import { conferirObra } from "./conferir";

const ORIG = "In the beginning the All was Mind, and the Mind was the substance of all that is, both seen and unseen.";
const BOA = "No princípio o Todo era Mente, e a Mente era a substância de tudo o que é, tanto o visto quanto o invisível.";

const obra = (secoes: { ancora: string; original: string; traducao: string }[]): Texto => ({
  obra: "x", titulo: "X", autor: "A", ano: 1900, estante: "hermetismo", natureza: "filosofico", resumo: "r",
  capitulos: [{ n: 1, titulo: "I", secoes }], secoes,
});

describe("conferirObra", () => {
  it("tradução boa não tem problema", () => {
    expect(conferirObra(obra([{ ancora: "I-1", original: ORIG, traducao: BOA }]))).toEqual([]);
  });
  it("tradução vazia", () => {
    expect(conferirObra(obra([{ ancora: "I-1", original: ORIG, traducao: "" }]))[0]).toMatchObject({ ancora: "I-1", tipo: "vazio" });
  });
  it("tradução curta demais (parágrafo omitido)", () => {
    expect(conferirObra(obra([{ ancora: "I-1", original: ORIG, traducao: "No princípio." }]))[0]).toMatchObject({ tipo: "proporcao" });
  });
  it("termo fora do glossário", () => {
    const p = conferirObra(obra([{ ancora: "I-1", original: ORIG, traducao: BOA.replace("o Todo", "Tot") }]));
    expect(p[0]).toMatchObject({ tipo: "proibido" });
  });
  it("âncora repetida", () => {
    const s = { ancora: "I-1", original: ORIG, traducao: BOA };
    expect(conferirObra(obra([s, s])).some((p) => p.tipo === "ancora")).toBe(true);
  });
});
