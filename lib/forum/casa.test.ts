import { expect, test } from "vitest";
import { ehNomeDaCasa } from "./casa";

test("ninguém se passa pela conta Anúbis, mas nomes compostos valem", () => {
  for (const n of ["Anúbis", " ANUBIS ", "a.n.u.b.i.s", "Anubis Oficial"]) expect(ehNomeDaCasa(n)).toBe(true);
  for (const n of ["Anubis Tarot da Lua", "Filha de Anúbis", "Ana"]) expect(ehNomeDaCasa(n)).toBe(false);
});
