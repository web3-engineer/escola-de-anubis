import { expect, it } from "vitest";
import { montarQuadro } from "./quadro";

const LINHAS = 128;
const ultima = new Date("2026-12-24T22:00:00Z");
const hora = (h: string, v: number | null) => ({ hora: h, medidaEm: h.replace("2026", "2025"), colunas: Array.from({ length: 12 }, () => (v === null ? null : Array.from({ length: LINHAS }, (_, l) => v + l))) });
const ver = (q: { pontos: string }) => Buffer.from(q.pontos, "base64");

it("põe cada hora no seu lugar, e o que falta fica em zero", () => {
  const q = montarQuadro([hora("2026-12-24T22:00:00.000Z", 500), hora("2026-12-23T23:00:00.000Z", 400), hora("2026-12-24T10:00:00.000Z", null)], ultima)!;
  expect([q.colunas, q.linhas, q.de, q.ate]).toEqual([288, LINHAS, "2026-12-23T23:00:00.000Z", "2026-12-24T23:00:00.000Z"]);
  expect([q.medidoDe, q.medidoAte]).toEqual(["2025-12-23T23:00:00.000Z", "2025-12-24T23:00:00.000Z"]);
  const p = ver(q);
  expect(p).toHaveLength(288 * LINHAS);
  const coluna = (n: number) => [...p.subarray(n * LINHAS, (n + 1) * LINHAS)];
  expect(Math.min(...coluna(0))).toBeGreaterThan(0);
  expect(new Set(coluna(11 * 12))).toEqual(new Set([0]));
  // A hora mais forte continua mais forte: a escala é a mesma para o dia inteiro.
  expect(coluna(287)[0]).toBeGreaterThan(coluna(0)[0]!);
});

it("sem nenhuma coluna não há desenho", () => {
  expect(montarQuadro([], ultima)).toBeNull();
  expect(montarQuadro([hora("2026-12-24T22:00:00.000Z", null)], ultima)).toBeNull();
});
