import { expect, it } from "vitest";
import { amostra, PALAVRAS_ABERTAS } from "./amostra";
import { lerTexto, listarObras } from "./carregar";

const conta = (cs: { secoes: { traducao: string }[] }[]) => cs.flatMap((c) => c.secoes).reduce((n, s) => n + s.traducao.split(/\s+/).filter(Boolean).length, 0);

it("todo livro da Escola abre com um começo que vale a visita, e nenhum se entrega inteiro", () => {
  for (const o of listarObras()) {
    const t = lerTexto(o.obra)!;
    const a = amostra(t.capitulos);
    expect(conta(a.capitulos), o.obra).toBeGreaterThan(500);
    expect(conta(a.capitulos), o.obra).toBeLessThanOrEqual(PALAVRAS_ABERTAS);
    expect(conta(a.capitulos) / conta(t.capitulos), o.obra).toBeLessThanOrEqual(1 / 3);
    expect(a.capitulos[0]!.secoes[0]!.ancora).toBe(t.capitulos[0]!.secoes[0]!.ancora);
    expect(a.para).toBeGreaterThanOrEqual(a.capitulos.at(-1)!.n);
  }
});
it("para entre trechos, nunca no meio de um", () => {
  const s = (ancora: string, n: number) => ({ ancora, original: "", traducao: Array(n).fill("a").join(" ") });
  const caps = [{ n: 1, titulo: "I", secoes: [s("a", 40)] }, { n: 2, titulo: "II", secoes: [s("b", 40), s("c", 40), s("d", 300)] }];
  const a = amostra(caps, 100);
  expect(a.capitulos.flatMap((c) => c.secoes.map((x) => x.ancora))).toEqual(["a", "b"]);
  expect(a.para).toBe(2);
});
