// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const marcar = vi.fn();
const atualizar = vi.fn();
vi.mock("@/lib/afiliados/admin", () => ({ marcarComoPago: (...a: unknown[]) => marcar(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => atualizar() }) }));

const { PagamentosAfiliados } = await import("./PagamentosAfiliados");

let el: HTMLDivElement;
let root: Root;
beforeEach(() => {
  marcar.mockReset();
  atualizar.mockReset();
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
});
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

const linhas = [
  { afiliadoId: "a1", codinome: "ana.a", nome: "Ana Maria Souza", cpf: "52998224725", pixTipo: "email", pixChave: "ana@exemplo.com", valor: 6000, pagamentos: 2, motivo: "minimo" },
  { afiliadoId: "b1", codinome: null, nome: "Bruno Alves Reis", cpf: "11144477735", pixTipo: "cpf", pixChave: "11144477735", valor: 1000, pagamentos: 0, motivo: "conta_apagada" },
];
const botoes = (texto: string) => [...el.querySelectorAll("button")].filter((b) => b.textContent === texto);

describe("PagamentosAfiliados", () => {
  it("lista vazia avisa", () => {
    act(() => root.render(createElement(PagamentosAfiliados, { linhas: [] })));
    expect(el.textContent).toContain("Ninguém para pagar agora.");
  });

  it("mostra o CPF mascarado e revela só a linha pedida", () => {
    act(() => root.render(createElement(PagamentosAfiliados, { linhas })));
    expect(el.textContent).toContain("***.982.247-**");
    expect(el.textContent).not.toContain("529.982.247-25");
    act(() => botoes("mostrar")[0].click());
    expect(el.textContent).toContain("529.982.247-25");
    expect(el.textContent).toContain("***.444.777-**");
    expect(el.textContent).toContain("conta apagada");
    expect(el.textContent).toContain("ana@exemplo.com");
  });

  it("confirma antes de marcar como pago", async () => {
    marcar.mockResolvedValue({});
    act(() => root.render(createElement(PagamentosAfiliados, { linhas })));
    act(() => botoes("Marcar como pago")[0].click());
    expect(marcar).not.toHaveBeenCalled();
    expect(el.textContent).toContain("Confirmar o pagamento de R$ 60,00 para Ana Maria Souza?");
    await act(async () => botoes("Confirmar")[0].click());
    expect(marcar).toHaveBeenCalledWith("a1", 6000, 2, false);
  });

  it("erro da ação aparece em alerta", async () => {
    marcar.mockResolvedValue({ erro: "Não foi possível concluir agora." });
    act(() => root.render(createElement(PagamentosAfiliados, { linhas })));
    act(() => botoes("Marcar como pago")[0].click());
    await act(async () => botoes("Confirmar")[0].click());
    expect(el.querySelector('[role="alert"]')?.textContent).toBe("Não foi possível concluir agora.");
    expect(botoes("Já enviei R$ 60,00")).toHaveLength(0);
  });

  it("saldo mudou: quem já fez o Pix registra o valor enviado", async () => {
    marcar.mockResolvedValueOnce({ erro: "O saldo mudou.", mudou: true }).mockResolvedValueOnce({});
    act(() => root.render(createElement(PagamentosAfiliados, { linhas })));
    act(() => botoes("Marcar como pago")[0].click());
    await act(async () => botoes("Confirmar")[0].click());
    expect(el.textContent).toContain("Você já enviou o Pix de R$ 60,00?");
    expect(botoes("Marcar como pago")).toHaveLength(1);
    await act(async () => botoes("Já enviei R$ 60,00")[0].click());
    expect(marcar).toHaveBeenLastCalledWith("a1", 6000, 2, true);
    expect(atualizar).toHaveBeenCalledTimes(1);
  });

  it("saldo mudou e o Pix não saiu: a lista é atualizada sem registrar", async () => {
    marcar.mockResolvedValueOnce({ erro: "O saldo mudou.", mudou: true });
    act(() => root.render(createElement(PagamentosAfiliados, { linhas })));
    act(() => botoes("Marcar como pago")[0].click());
    await act(async () => botoes("Confirmar")[0].click());
    act(() => botoes("Ainda não enviei")[0].click());
    expect(marcar).toHaveBeenCalledTimes(1);
    expect(atualizar).toHaveBeenCalledTimes(1);
  });
});
