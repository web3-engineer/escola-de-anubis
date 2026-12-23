import { expect, it } from "vitest";
import { BASTAM, cuidadosDoDia, podeSerHoje } from "./cuidados";

it("cada dia da semana tem os cuidados de sempre e um do planeta", () => {
  const semana = Array.from({ length: 7 }, (_, i) => cuidadosDoDia(`2026-12-${20 + i}`)); // 20/12/2026 é domingo
  expect(semana[0]!.map((c) => c.id)).toEqual(["limao", "agua", "meditar", "sol", "gratidao"]);
  expect(semana[3]!.map((c) => c.id)).toContain("leitura");
  expect(new Set(semana.map((d) => d[3]!.id)).size).toBe(7);
  for (const d of semana) {
    expect(new Set(d.map((c) => c.id)).size).toBe(d.length);
    expect(d.length).toBeGreaterThan(BASTAM);
    for (const c of d) expect(c.id).toMatch(/^[a-z-]{1,30}$/); // a mesma regra do banco
  }
});

it("aceita o hoje de qualquer fuso e recusa o resto", () => {
  const agora = new Date("2026-12-23T23:30:00Z");
  expect(["2026-12-22", "2026-12-23", "2026-12-24"].every((d) => podeSerHoje(d, agora))).toBe(true);
  expect(["2026-12-21", "2026-12-25", "2026-13-45", "ontem", ""].some((d) => podeSerHoje(d, agora))).toBe(false);
});
