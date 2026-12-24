import { expect, it } from "vitest";
import { livroDoLink, lugarDeLeitura } from "./lugar";

it("o link da ficha abre na página: onde parou, ou a primeira", () => {
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", null)).toBe("/biblioteca/textos/kybalion/1");
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", { cap: 3, ancora: "III-12" })).toBe("/biblioteca/textos/kybalion/3#III-12");
  expect(lugarDeLeitura("/biblioteca/textos/kybalion", { cap: 0, ancora: "x" })).toBe("/biblioteca/textos/kybalion/1");
});
it("os outros links ficam como estão", () => {
  for (const h of ["/biblioteca/textos/kybalion/2", "/biblioteca/v/ankh", "/ritual", "/biblioteca/textos/sefer-yetzirah#5-1"]) {
    expect(lugarDeLeitura(h, { cap: 3, ancora: "a" })).toBe(h);
    expect(livroDoLink(h)).toBeNull();
  }
});
