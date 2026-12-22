// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ApagarConta } from "./ApagarConta";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const apagarConta = vi.hoisted(() => vi.fn());
vi.mock("@/lib/perfil/acoes", () => ({ apagarConta }));

let el: HTMLDivElement;
let root: Root;

beforeEach(() => {
  apagarConta.mockReset().mockResolvedValue({});
  localStorage.setItem("anubis:caderno:x", "rascunho");
  el = document.body.appendChild(document.createElement("div"));
  root = createRoot(el);
  act(() => root.render(createElement(ApagarConta)));
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

async function enviar(palavra: string) {
  el.querySelector("input")!.value = palavra;
  await act(async () => el.querySelector("button")!.click());
}

it("com a palavra errada, os rascunhos do aparelho continuam e o motivo aparece", async () => {
  apagarConta.mockResolvedValue({ erro: "Digite APAGAR para confirmar." });
  await enviar("apaga");
  expect(localStorage.getItem("anubis:caderno:x")).toBe("rascunho");
  expect(el.textContent).toContain("Digite APAGAR para confirmar.");
});

it("com a palavra certa, apaga a conta e limpa o aparelho", async () => {
  await enviar(" apagar ");
  expect(apagarConta).toHaveBeenCalledTimes(1);
  expect(localStorage.getItem("anubis:caderno:x")).toBeNull();
});

const AVISO =
  "Você participa do Programa de Afiliados. Ao apagar a conta, seu nome completo, CPF, chave Pix e o histórico de vendas ficam guardados por 5 anos depois do último pagamento, por obrigação fiscal. O saldo liberado será pago na chave Pix cadastrada, mesmo abaixo do mínimo.";

it("afiliado vê o aviso de guarda fiscal antes da confirmação", () => {
  act(() => root.render(createElement(ApagarConta, { afiliado: true })));
  expect(el.textContent).toContain(AVISO);
  expect(el.innerHTML.indexOf("Programa de Afiliados")).toBeLessThan(el.innerHTML.indexOf('id="confirmacao"'));
});

it("quem não é afiliado não vê o aviso", () => {
  expect(el.textContent).not.toContain("Programa de Afiliados");
});
