// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const gerar = vi.fn();
const cancelar = vi.fn();
vi.mock("@/lib/convites/acoes", () => ({
  gerarConviteMembro: (...a: unknown[]) => gerar(...a),
  cancelarConviteMembro: (...a: unknown[]) => cancelar(...a),
}));

import { MeusConvites, type ConviteDoMembro } from "./MeusConvites";

let el: HTMLDivElement;
let root: Root;
const escrever = vi.fn(async () => {});

beforeEach(() => {
  Object.defineProperty(navigator, "clipboard", { value: { writeText: escrever }, configurable: true });
  escrever.mockClear();
  gerar.mockReset();
  cancelar.mockReset();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

const convites: ConviteDoMembro[] = [
  { codigo: "ANUBIS-ESPERA000001", nota: "Ana, do grupo", estado: "esperando", expira_em: "2026-12-21T15:00:00Z", usado_em: null },
  { codigo: "ANUBIS-USADO0000001", nota: null, estado: "usado", expira_em: "2026-12-15T15:00:00Z", usado_em: "2026-12-10T15:00:00Z" },
  { codigo: "ANUBIS-EXPIRA000001", nota: null, estado: "expirado", expira_em: "2026-12-05T15:00:00Z", usado_em: null },
  { codigo: "ANUBIS-CANCEL000001", nota: null, estado: "cancelado", expira_em: "2026-12-20T15:00:00Z", usado_em: null },
];

const ORIGEM = "https://escola.test";
const montar = (restantes: number, lista = convites, suspenso = false) =>
  act(() => root.render(createElement(MeusConvites, { restantes, ano: 2026, convites: lista, origem: ORIGEM, suspenso })));
const itens = () => [...el.querySelectorAll("li")];
const botoes = (li: Element) => [...li.querySelectorAll("button")].map((b) => b.textContent);

it("mostra o saldo do ano", () => {
  montar(11);
  expect(el.textContent).toContain("Restam 11 de 12 convites em 2026.");
  montar(1);
  expect(el.textContent).toContain("Resta 1 de 12 convites em 2026.");
  expect(el.querySelector("form")).not.toBeNull();
});

it("sem saldo: some o formulário e diz quando volta", () => {
  montar(0);
  expect(el.querySelector("form")).toBeNull();
  expect(el.textContent).toContain("Seus 12 convites de 2026 estão em uso. Um convite que expirar ou for cancelado sem uso volta para você, e os 12 renovam em 1º de janeiro.");
});

it("mostra o estado de cada convite com a data de São Paulo e a nota", () => {
  montar(11);
  const [espera, usado, expirado, cancelado] = itens();
  expect(espera!.textContent).toContain("Esperando uso até 21/12");
  expect(espera!.textContent).toContain("Ana, do grupo");
  expect(usado!.textContent).toContain("Usado em 10/12");
  expect(expirado!.textContent).toContain("Expirou em 05/12");
  expect(cancelado!.textContent).toContain("Cancelado");
});

it("só o convite esperando uso tem copiar e cancelar", () => {
  montar(11);
  const [espera, ...outros] = itens();
  expect(botoes(espera!)).toEqual(["Copiar link", "Cancelar"]);
  for (const li of outros) expect(botoes(li)).toEqual([]);
});

it("copiar link escreve o link do convite e confirma", async () => {
  montar(11);
  const copiar = itens()[0]!.querySelector("button")!;
  await act(async () => copiar.click());
  expect(escrever).toHaveBeenCalledWith(`${ORIGEM}/rito/convite?codigo=ANUBIS-ESPERA000001`);
  expect(copiar.textContent).toBe("Link copiado");
});

it("cancelar chama a ação com o código", async () => {
  montar(11);
  const botao = [...itens()[0]!.querySelectorAll("button")].find((b) => b.textContent === "Cancelar")!;
  await act(async () => botao.click());
  expect(cancelar).toHaveBeenCalledWith("ANUBIS-ESPERA000001");
});

it("depois de gerar, mostra o novo link em destaque para copiar", async () => {
  gerar.mockResolvedValue({ codigo: "ANUBIS-NOVO00000001" });
  montar(11, []);
  const form = el.querySelector("form")!;
  await act(async () => form.requestSubmit());
  expect(el.textContent).toContain(`${ORIGEM}/rito/convite?codigo=ANUBIS-NOVO00000001`);
  const copiar = [...el.querySelectorAll("button")].find((b) => b.textContent === "Copiar link")!;
  await act(async () => copiar.click());
  expect(escrever).toHaveBeenCalledWith(`${ORIGEM}/rito/convite?codigo=ANUBIS-NOVO00000001`);
});

it("mostra o erro da ação", async () => {
  gerar.mockResolvedValue({ erro: "Seus 12 convites de 2026 já foram usados. Eles voltam em 1º de janeiro." });
  montar(1, []);
  await act(async () => el.querySelector("form")!.requestSubmit());
  expect(el.textContent).toContain("Seus 12 convites de 2026 já foram usados.");
});

it("o destaque do novo convite some quando ele é cancelado", async () => {
  gerar.mockResolvedValue({ codigo: "ANUBIS-NOVO00000001" });
  montar(11, []);
  await act(async () => el.querySelector("form")!.requestSubmit());
  expect(el.textContent).toContain("Convite criado.");
  montar(12, [{ codigo: "ANUBIS-NOVO00000001", nota: null, estado: "cancelado", expira_em: "2026-12-21T15:00:00Z", usado_em: null }]);
  expect(el.textContent).not.toContain("Convite criado.");
  expect(el.textContent).not.toContain("ANUBIS-NOVO00000001");
});

it("membro suspenso: aviso claro, sem formulário e sem copiar ou cancelar", () => {
  montar(11, convites, true);
  expect(el.querySelector("form")).toBeNull();
  expect(el.textContent).toContain("Sua conta está suspensa. Enquanto isso, você não pode convidar e os seus convites não valem.");
  expect(el.querySelectorAll("button")).toHaveLength(0);
});

it("se o celular não deixa copiar, mostra o link para a pessoa copiar à mão", async () => {
  escrever.mockRejectedValueOnce(new Error("negado"));
  montar(11);
  const copiar = itens()[0]!.querySelector("button")!;
  await act(async () => copiar.click());
  expect(itens()[0]!.textContent).toContain(`${ORIGEM}/rito/convite?codigo=ANUBIS-ESPERA000001`);
});
