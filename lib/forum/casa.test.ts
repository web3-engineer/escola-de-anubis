import { expect, test } from "vitest";
import { ehNomeDaCasa } from "./casa";

test("ninguém se passa pelas contas da casa, mas nomes compostos valem", () => {
  for (const n of ["Anúbis", " ANUBIS ", "a.n.u.b.i.s", "Anubis Oficial", "A Testemunha", "a testemunha."]) expect(ehNomeDaCasa(n)).toBe(true);
  for (const n of ["Anubis Tarot da Lua", "Filha de Anúbis", "Ana", "Testemunha da Lua"]) expect(ehNomeDaCasa(n)).toBe(false);
});
