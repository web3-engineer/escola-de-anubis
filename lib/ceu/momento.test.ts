import * as A from "astronomy-engine";
import { expect, it } from "vitest";
import { aplicar, direcao, escolherOlhar, camera, projetar, type M3, type V3 } from "./projecao";
import { ceuDe, estrelas } from "./momento";

const FORTALEZA = { lat: -3.73, lon: -38.52, fuso: "America/Fortaleza" };
const altura = (m: M3, v: V3) => (Math.asin(aplicar(m, v)[2]) * 180) / Math.PI;

it("o catálogo tem as estrelas de verdade: Sirius é a mais clara", () => {
  const e = estrelas();
  expect(e.length).toBeGreaterThan(5000);
  expect(e[0]!.mag).toBeCloseTo(-1.45, 1);
  const sirius = direcao(101.287, -16.716);
  expect(e[0]!.v[0] * sirius[0] + e[0]!.v[1] * sirius[1] + e[0]!.v[2] * sirius[2]).toBeGreaterThan(0.99999);
});

it("põe cada estrela na altura e na direção em que ela estava naquele lugar e minuto", () => {
  const ceu = ceuDe({ data: "1990-03-12", hora: "21:30", ...FORTALEZA });
  const obs = new A.Observer(FORTALEZA.lat, FORTALEZA.lon, 0);
  const quando = new Date("1990-03-13T00:30:00Z");
  for (const [ra, dec] of [[101.287, -16.716], [186.65, -63.1], [88.79, 7.41]] as const) {
    const eqd = A.RotateVector(A.Rotation_EQJ_EQD(quando), A.VectorFromSphere(new A.Spherical(dec, ra, 1), quando));
    const s = A.EquatorFromVector(eqd);
    const h = A.Horizon(quando, obs, s.ra, s.dec);
    const [n, w, z] = aplicar(ceu.horizonte, direcao(ra, dec));
    expect((Math.asin(z) * 180) / Math.PI).toBeCloseTo(h.altitude, 1);
    expect(((Math.atan2(-w, n) * 180) / Math.PI + 360) % 360).toBeCloseTo(h.azimuth, 1);
  }
});

it("Lua, Sol e planetas entram com o nome e só eles", () => {
  const ceu = ceuDe({ data: "2017-08-21", hora: "15:25", lat: 36.97, lon: -87.66, fuso: "America/Chicago" });
  expect(ceu.corpos.map((c) => c.nome)).toEqual(["Sol", "Lua", "Mercúrio", "Vênus", "Marte", "Júpiter", "Saturno"]);
  // Dia de eclipse total: Sol e Lua juntos no céu, e a Lua apagada.
  const [sol, lua] = ceu.corpos;
  expect(sol!.v[0] * lua!.v[0] + sol!.v[1] * lua!.v[1] + sol!.v[2] * lua!.v[2]).toBeGreaterThan(0.999);
  expect(lua!.luz).toBeLessThan(0.02);
});

it("sem a hora, mostra o céu daquela noite, às nove", () => {
  const dia = { data: "1990-03-12", ...FORTALEZA };
  expect(ceuDe({ ...dia, hora: null }).horizonte).toEqual(ceuDe({ ...dia, hora: "21:00" }).horizonte);
});

it("o olhar escolhido fica acima do horizonte e o centro dele cai no meio da tela", () => {
  const ceu = ceuDe({ data: "1990-03-12", hora: "21:30", ...FORTALEZA });
  const { az, alt } = escolherOlhar(ceu, estrelas(), 375 / 812);
  expect(alt).toBeGreaterThan(20);
  const c = camera(az, alt);
  const a = (az * Math.PI) / 180;
  const h = (alt * Math.PI) / 180;
  const [x, y] = projetar(aplicar(c, [Math.cos(h) * Math.cos(a), -Math.cos(h) * Math.sin(a), Math.sin(h)]))!;
  expect(x).toBeCloseTo(0);
  expect(y).toBeCloseTo(0);
  expect(altura(ceu.horizonte, direcao(0, -90))).toBeCloseTo(-FORTALEZA.lat, 0); // o polo sul fica na altura da latitude
});
