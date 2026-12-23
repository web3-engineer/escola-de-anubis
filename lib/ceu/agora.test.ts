import { expect, it } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { lugarDe, montarAgora } from "./agora";

const mapa = calcularMapa({ data: "1990-03-02", hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const fortaleza = { lat: -3.73, lon: -38.52 };
const em = (iso: string) => montarAgora(new Date(iso), "America/Fortaleza", fortaleza, mapa);

it("de dia o céu vale até o pôr do sol; de noite, até ele nascer: são dois filmes por dia", () => {
  const dia = em("2026-12-23T15:00:00Z"); // meio-dia em Fortaleza
  expect(dia).toMatchObject({ dia: true, momento: { data: "2026-12-23", hora: "12:00" } });
  const poe = new Date(dia.ate).toISOString();
  expect(poe > "2026-12-23T20:20" && poe < "2026-12-23T20:50").toBe(true); // 17h35
  const noite = em(new Date(dia.ate + 60_000 * 5).toISOString());
  expect(noite.dia).toBe(false);
  const nasce = new Date(noite.ate).toISOString();
  expect(nasce > "2026-12-24T08:10" && nasce < "2026-12-24T08:45").toBe(true); // 5h27
  // Depois da meia-noite ainda é a mesma noite.
  expect(Math.abs(em("2026-12-24T04:00:00Z").ate - noite.ate)).toBeLessThan(60_000);
});
it("mostra os sete astros de hoje em volta das marcas da pessoa", () => {
  const { viagem } = em("2026-12-23T15:00:00Z");
  expect(viagem.marcas).toHaveLength(4);
  expect(viagem.agora).toHaveLength(7);
  expect(viagem.agora![0]!.lon).toBeCloseTo(271.6, 0); // Sol a 1° de Capricórnio
});
it("olha da cidade natal enquanto o relógio for o de lá; de longe, do lugar do fuso; sem lugar certo, não inventa", () => {
  const recife = { lat: -8.05, lon: -34.9, fuso: "America/Recife" };
  expect(lugarDe("America/Recife", recife)).toEqual({ lat: -8.05, lon: -34.9 });
  expect(lugarDe("Europe/Lisbon", recife)!.lat).toBeCloseTo(38.7, 1);
  expect(lugarDe("Antarctica/Troll", recife)).toBeNull();
});
