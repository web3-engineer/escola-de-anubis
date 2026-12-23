import { expect, it } from "vitest";
import { figurasNoCampo } from "./desenho";
import { ceuDe, estrelas } from "./momento";
import { aplicar, camera, escolherOlhar, meiaAltura, multiplicar } from "./projecao";

const campo = (hora: string, proporcao: number) => {
  const ceu = ceuDe({ data: "1990-03-12", hora, lat: -3.73, lon: -38.52, fuso: "America/Fortaleza" });
  const { az, alt } = escolherOlhar(ceu, estrelas(), proporcao);
  const my = meiaAltura(proporcao);
  return { ceu, figuras: figurasNoCampo(ceu, estrelas(), multiplicar(camera(az, alt), ceu.horizonte), my * proporcao, my) };
};

it("numa noite de março em Fortaleza, Órion e o Cão Maior estão no céu, com nome", () => {
  const nomes = campo("21:30", 375 / 812).figuras.filter((f) => f.nomeada).map((f) => f.nome);
  expect(nomes).toEqual(expect.arrayContaining(["Órion", "Cão Maior"]));
  expect(nomes.length).toBeLessThanOrEqual(4);
});
it("só entram figuras com estrelas acima do horizonte, e as mais claras se desenham primeiro", () => {
  for (const hora of ["03:00", "12:00", "21:30"]) {
    const { ceu, figuras } = campo(hora, 1.6);
    expect(figuras.length).toBeGreaterThan(5);
    for (const f of figuras) expect(f.trechos.some((t) => aplicar(ceu.horizonte, t.a)[2] > 0 || aplicar(ceu.horizonte, t.b)[2] > 0)).toBe(true);
    const vezes = (p: boolean) => figuras.filter((f) => f.principal === p).map((f) => f.vez);
    expect(Math.max(...vezes(true))).toBeLessThan(Math.min(...vezes(false)));
  }
});
