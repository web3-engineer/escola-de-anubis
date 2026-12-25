import { expect, it } from "vitest";
import { calcularMapa } from "./mapa";
import { pontosDaRoda } from "./roda";

it("põe os dez astros e o Nodo na roda sem um encostar no outro", () => {
  for (const data of ["1990-03-02", "1962-02-04", "2000-05-05", "1984-11-20"]) {
    const pontos = pontosDaRoda(calcularMapa({ data, hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" }));
    expect(new Set(pontos.map((p) => p.id)).size).toBe(11);
    for (const a of pontos) for (const b of pontos) {
      if (a.id === b.id || a.nivel !== b.nivel || a.nivel === 2) continue;
      expect(Math.abs(((a.lon - b.lon + 540) % 360) - 180), `${data} ${a.id} ${b.id}`).toBeGreaterThanOrEqual(11);
    }
  }
});
