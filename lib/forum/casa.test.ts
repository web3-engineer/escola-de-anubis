import { expect, test } from "vitest";
import { ehNomeDaCasa, falaNoFeed, podePublicar } from "./casa";

test("ninguém se passa pelas contas da casa, mas nomes compostos valem", () => {
  for (const n of ["Anúbis", " ANUBIS ", "a.n.u.b.i.s", "Anubis Oficial", "A Testemunha", "a testemunha.", "Nefertite", "NEFERTÍTI", "Rainha Nefertite"]) expect(ehNomeDaCasa(n)).toBe(true);
  for (const n of ["Anubis Tarot da Lua", "Filha de Anúbis", "Ana", "Testemunha da Lua", "Nefertite da Lua"]) expect(ehNomeDaCasa(n)).toBe(false);
});

test("no feed publicam os ADMs e as vozes da casa, nunca quem está suspenso", () => {
  const p = { papel: "membro", voz: false, testemunha: false, suspenso: false } as const;
  expect(podePublicar(p)).toBe(false);
  expect([podePublicar({ ...p, papel: "admin" }), podePublicar({ ...p, voz: true }), podePublicar({ ...p, testemunha: true })]).toEqual([true, true, true]);
  expect(podePublicar({ ...p, papel: "admin", suspenso: true })).toBe(false);
});

test("ADM fora do feed publica, mas só no próprio perfil", () => {
  const p = { papel: "admin", voz: false, testemunha: false, suspenso: false, fora_do_feed: true } as const;
  expect([podePublicar(p), falaNoFeed(p), falaNoFeed({ ...p, fora_do_feed: false }), falaNoFeed({ ...p, voz: true })]).toEqual([true, false, true, true]);
});
