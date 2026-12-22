import { describe, expect, it } from "vitest";
import { signosPossiveis } from "./certeza";
import { calcularMapa } from "./mapa";
import { CORPOS, type Mapa } from "./tipos";

const lugar = { lat: -8.05, lon: -34.9, fusoIana: "America/Recife" };
const em = (data: string, hora: string | null) => calcularMapa({ data, hora, ...lugar });
const antigo = (m: Mapa): Mapa => ({ ...m, signosDoDia: undefined });

describe("signosPossiveis", () => {
  it("com a hora, há um signo só e nada a mais no mapa", () => {
    const m = em("1990-03-20", "08:00");
    expect(signosPossiveis(m, "sol")).toEqual(["peixes"]);
    expect(m).not.toHaveProperty("signosDoDia");
  });
  it("sem a hora, o Sol mostra os dois signos no dia do equinócio e um só fora dele", () => {
    expect(signosPossiveis(em("1990-03-20", null), "sol")).toEqual(["peixes", "aries"]);
    expect(signosPossiveis(em("1990-03-10", null), "sol")).toEqual(["peixes"]);
  });
  it("em qualquer hora do dia, o signo verdadeiro está entre os possíveis (mapa novo e antigo)", () => {
    for (let i = 0; i < 60; i++) {
      const data = new Date(Date.UTC(1984, 0, 3 + i * 97)).toISOString().slice(0, 10);
      const semHora = em(data, null);
      for (const hora of ["00:00", "05:30", "18:10", "23:59"]) {
        const certo = em(data, hora);
        for (const c of CORPOS) {
          expect(signosPossiveis(semHora, c), `${data} ${hora} ${c}`).toContain(certo.corpos[c].signo);
          expect(signosPossiveis(antigo(semHora), c), `antigo ${data} ${hora} ${c}`).toContain(certo.corpos[c].signo);
        }
      }
    }
  }, 20_000); // calcula centenas de mapas: com o computador ocupado passa dos 5 s padrão
});
