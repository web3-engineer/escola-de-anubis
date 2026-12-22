import { describe, expect, it } from "vitest";
import { assinaturaDasPerguntas, esquemaPerguntas, PERGUNTAS_PADRAO, perguntasGuardadas } from "./perguntas";

const copia = () => structuredClone(PERGUNTAS_PADRAO);

describe("perguntas do rito", () => {
  it("de fábrica são três e passam na validação", () => {
    expect(PERGUNTAS_PADRAO).toHaveLength(3);
    expect(esquemaPerguntas.safeParse(PERGUNTAS_PADRAO).success).toBe(true);
  });
  it("sem nada guardado, JSON quebrado ou conteúdo inválido: valem as de fábrica", () => {
    for (const v of [null, undefined, "", "{", "[]", '[{"texto":"x","opcoes":[]}]', '"oi"']) expect(perguntasGuardadas(v)).toBe(PERGUNTAS_PADRAO);
  });
  it("o que o admin guardou vale, com espaços aparados", () => {
    const p = copia().slice(0, 1);
    p[0]!.texto = "  O que te chama?  ";
    expect(perguntasGuardadas(JSON.stringify(p))[0]!.texto).toBe("O que te chama?");
  });
  it("recusa o que quebraria o rito", () => {
    const casos: [string, (p: ReturnType<typeof copia>) => void][] = [
      ["pergunta vazia", (p) => (p[0]!.texto = " ")],
      ["resposta vazia", (p) => (p[0]!.opcoes[0]!.texto = "")],
      ["uma resposta só", (p) => p[0]!.opcoes.splice(1)],
      ["respostas iguais", (p) => (p[0]!.opcoes[1]!.texto = p[0]!.opcoes[0]!.texto.toUpperCase())],
      ["sem capítulo", (p) => (p[0]!.opcoes[0]!.capitulos = [])],
      ["capítulo 8", (p) => (p[0]!.opcoes[0]!.capitulos = [8])],
      ["capítulo repetido", (p) => (p[0]!.opcoes[0]!.capitulos = [1, 1])],
    ];
    for (const [nome, mexer] of casos) {
      const p = copia();
      mexer(p);
      expect(esquemaPerguntas.safeParse(p).success, nome).toBe(false);
    }
  });
  it("a assinatura muda com texto, peso e ordem, e só com eles", () => {
    const base = assinaturaDasPerguntas(PERGUNTAS_PADRAO);
    expect(assinaturaDasPerguntas(copia())).toBe(base);
    const texto = copia();
    texto[0]!.texto += "!";
    const peso = copia();
    peso[0]!.opcoes[0]!.capitulos = [2];
    for (const p of [texto, peso, copia().reverse()]) expect(assinaturaDasPerguntas(p)).not.toBe(base);
  });
});
it("capítulo fora dos sete é recusado com mensagem em português", () => {
  const p = structuredClone(PERGUNTAS_PADRAO);
  for (const invalido of [0, 8, 1.5, NaN]) {
    p[0]!.opcoes[0]!.capitulos = [invalido];
    const r = esquemaPerguntas.safeParse(p);
    expect(r.error?.issues[0]?.message).toBe("Escolha um dos sete capítulos para cada resposta.");
  }
});
