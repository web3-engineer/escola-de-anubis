// @vitest-environment jsdom
import { createElement } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const { marcarPratica } = vi.hoisted(() => ({ marcarPratica: vi.fn() }));
vi.mock("@/lib/ritual/acoes", () => ({ marcarPratica }));
const { ObjetivoCarta } = await import("./ObjetivoCarta");
let tela: ReturnType<typeof abrirTela>;
const objetivo = { id: "tiragem-a", dia: "2026-12-25", titulo: "O Sol", pratica: "Cuide de uma pequena luz.", concluida: false };
beforeEach(() => marcarPratica.mockReset());
afterEach(() => tela.fechar());

it("nasce pendente e só marca como feito depois de salvar", async () => {
  marcarPratica.mockResolvedValue({ ok: true });
  tela = abrirTela(createElement(ObjetivoCarta, { objetivo }));
  expect(tela.el.textContent).toContain("Objetivo de hoje · pendente");
  await tela.tocar(/Marcar como feito/);
  expect(marcarPratica).toHaveBeenCalledWith("tiragem-a", "2026-12-25", true);
  expect(tela.el.textContent).toContain("Objetivo concluído");
  await tela.tocar(/Marcar como pendente/);
  expect(marcarPratica).toHaveBeenLastCalledWith("tiragem-a", "2026-12-25", false);
});
it("não marca como concluída quando o servidor recusa", async () => {
  marcarPratica.mockResolvedValue({ ok: false, erro: "Tente novamente." });
  tela = abrirTela(createElement(ObjetivoCarta, { objetivo }));
  await tela.tocar(/Marcar como feito/);
  expect(tela.alerta()).toBe("Tente novamente.");
  expect(tela.el.textContent).toContain("pendente");
});
