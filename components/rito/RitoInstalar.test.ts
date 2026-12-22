// @vitest-environment jsdom
import { createElement as h } from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const push = vi.fn();
const replace = vi.fn();
const avisar = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => router }));
const router = { push, replace };
vi.mock("@/lib/avisos/instalar", () => ({ avisarInstalar: () => avisar() }));
import { RitoInstalar } from "./RitoInstalar";

type J = Window & { __anubisInstalar?: unknown; __anubisInstalado?: boolean };
const oferta = (outcome: string) => ({ prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome }) });
let t: ReturnType<typeof abrirTela>;
beforeEach(() => {
  vi.clearAllMocks();
  avisar.mockResolvedValue(undefined);
  delete (window as J).__anubisInstalar;
  delete (window as J).__anubisInstalado;
});
afterEach(() => t.fechar());

it("“Agora não”: deixa o convite no sino e entra no Templo", async () => {
  (window as J).__anubisInstalar = oferta("accepted");
  t = abrirTela(h(RitoInstalar));
  await t.tocar(/Agora não/);
  expect(avisar).toHaveBeenCalledTimes(1);
  expect(push).toHaveBeenCalledWith("/templo");
});
it("instalou: confirma e entra sem deixar aviso", async () => {
  (window as J).__anubisInstalar = oferta("accepted");
  t = abrirTela(h(RitoInstalar));
  await t.tocar(/Instalar a Escola/);
  expect(t.titulo()).toBe("A Escola agora vai com você");
  await t.tocar(/Entrar no Templo/);
  expect(avisar).not.toHaveBeenCalled();
});
it("recusou no pedido do navegador: o convite vai para o sino", async () => {
  (window as J).__anubisInstalar = oferta("dismissed");
  t = abrirTela(h(RitoInstalar));
  await t.tocar(/Instalar a Escola/);
  expect(t.titulo()).toBe("Sem pressa");
  await t.tocar(/Entrar no Templo/);
  expect(avisar).toHaveBeenCalled();
});
it("a rede falhou ao deixar o aviso: a pessoa entra do mesmo jeito", async () => {
  avisar.mockRejectedValue(new Error("rede"));
  t = abrirTela(h(RitoInstalar));
  await t.tocar(/Entrar no Templo/);
  expect(push).toHaveBeenCalledWith("/templo");
});
it("já está no app: pula o passo", () => {
  (window as J).__anubisInstalado = true;
  t = abrirTela(h(RitoInstalar));
  expect(replace).toHaveBeenCalledWith("/templo");
  expect(t.el.textContent).toBe("");
});
