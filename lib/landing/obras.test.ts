import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { listarObras } from "@/lib/biblioteca/carregar";
import { obrasDaEntrada } from "./obras";

it("conta as mesmas obras e capas sem precisar carregar seus capítulos", () => {
  const resumidas = listarObras().map(({ obra, capa }) => ({ obra, ...(capa ? { capa } : {}) }));
  expect(obrasDaEntrada()).toEqual(resumidas);
});
