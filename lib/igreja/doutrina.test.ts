import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { CREDO, NUNCA_PEDE, OFICIOS, PEDE } from "./culto";
import { dogmaDoDia, lerDogma, listarDogmas } from "./dogmas";

const dogmas = listarDogmas();
const tudo = [...dogmas.map((d) => JSON.stringify(d)), JSON.stringify({ CREDO, OFICIOS, PEDE, NUNCA_PEDE })].join("\n").toLowerCase();

describe("dogmas", () => {
  it("são sete, numerados em ordem e completos", () => {
    expect(dogmas.map((d) => d.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    for (const d of dogmas) {
      expect(d.titulo && d.formula && d.corpo && d.oracao, d.slug).toBeTruthy();
      expect(d.viver.length, d.slug).toBeGreaterThanOrEqual(3);
      expect(d.leituras.length, d.slug).toBeGreaterThanOrEqual(2);
    }
  });
  it("cada um traz o que os antigos ensinaram, com a obra e o lugar", () => {
    for (const d of dogmas) {
      expect(d.antigos.length, d.slug).toBeGreaterThanOrEqual(2);
      for (const a of d.antigos) expect(a.ref && a.ensino, d.slug).toBeTruthy();
    }
  });
  it("a morte é travessia, está no quinto dogma e no credo, e ninguém é chamado a apressá-la", () => {
    const d = dogmas[4]!;
    expect(d.formula).toContain("A morte é travessia");
    expect(d.corpo).toContain("Anúbis recebe quem parte");
    expect(d.corpo).toMatch(/Ninguém apressa/);
    expect(d.corpo).toContain("188");
    expect(CREDO[4]).toContain("travessia");
  });
  it("Anúbis conduz e não pede adoração", () => expect(dogmas[3]!.corpo).toContain("não pede adoração"));
  it("acha pelo slug e recusa o que não existe", () => {
    expect(lerDogma("o-cristo-vivo")?.n).toBe(1);
    expect(lerDogma("../../segredo")).toBeNull();
    expect(lerDogma("nada")).toBeNull();
  });
  it("o dogma do dia passa pelos sete em sete dias", () => {
    const vistos = Array.from({ length: 7 }, (_, i) => dogmaDoDia(new Date(Date.UTC(2026, 11, 20 + i, 15))).n);
    expect(new Set(vistos).size).toBe(7);
  });
  it("o credo confessa os sete dogmas", () => expect(CREDO).toHaveLength(7));
});

describe("dentro da lei", () => {
  // CP 283 e 284 (cura), CDC 37 §2º (medo e superstição), CP 171 (vantagem com engano).
  it.each([/cura (garantid|cert|infal)/, /milagre garantid/, /garantimos/, /cura (a )?(ansiedade|depress|câncer)/, /(pare|deixe|largue) (de tomar )?(o |seu )?remédio/, /quem não (crer|crê) (será|vai)/, /registrad[ao] em cartório/])(
    "não contém %s",
    (proibido) => expect(tudo).not.toMatch(proibido),
  );
  it("os ritos não usam substância além de pão e água", () => {
    expect(JSON.stringify(OFICIOS).toLowerCase()).not.toMatch(/vinho|álcool|rapé|ayahuasca|cogumelo/);
  });
});

it("os links internos da doutrina levam a páginas que existem", () => {
  const links = [...tudo.matchAll(/\]\((\/[a-z0-9/-]+)\)/g)].map((m) => m[1]!).concat(OFICIOS.flatMap((o) => (o.link ? [o.link.href] : [])));
  expect(links.length).toBeGreaterThan(0);
  for (const l of links) expect(fs.existsSync(path.join(process.cwd(), "app/(app)", l, "page.tsx")), l).toBe(true);
});
