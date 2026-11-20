import { describe, expect, it } from "vitest";
import { tiragemDeHoje } from "./hoje";

const agora = new Date("2026-11-19T13:00:00Z"); // 10:00 em São Paulo

describe("tiragemDeHoje", () => {
  it("devolve a tiragem cujo dia é hoje no fuso em que ela foi feita", () => {
    const t = { dia: "2026-11-19", fuso_iana: "America/Sao_Paulo", carta: 3 };
    expect(tiragemDeHoje(t, agora)).toBe(t);
  });

  it("a carta de ontem à noite NÃO é a de hoje, mesmo com menos de 24 horas", () => {
    // sorteada às 21:00 de 18/11 em São Paulo, 13 horas antes de "agora"
    expect(tiragemDeHoje({ dia: "2026-11-18", fuso_iana: "America/Sao_Paulo", carta: 3 }, agora)).toBeNull();
  });

  it("usa o fuso da própria tiragem", () => {
    // 13:00Z já é 22:00 de 19/11 em Tóquio
    expect(tiragemDeHoje({ dia: "2026-11-19", fuso_iana: "Asia/Tokyo", carta: 1 }, agora)).not.toBeNull();
    expect(tiragemDeHoje({ dia: "2026-11-18", fuso_iana: "Asia/Tokyo", carta: 1 }, agora)).toBeNull();
  });

  it("sem tiragem ou com fuso inválido, devolve null", () => {
    expect(tiragemDeHoje(null, agora)).toBeNull();
    expect(tiragemDeHoje(undefined, agora)).toBeNull();
    expect(tiragemDeHoje({ dia: "2026-11-19", fuso_iana: "Marte/Fobos", carta: 1 }, agora)).toBeNull();
  });
});
