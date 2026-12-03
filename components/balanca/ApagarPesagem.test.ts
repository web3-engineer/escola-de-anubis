// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const apagarPesagem = vi.fn();
const refresh = vi.fn();
vi.mock("@/lib/balanca/acoes", () => ({ apagarPesagem: (...a: unknown[]) => apagarPesagem(...a) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
import { ApagarPesagem } from "./ApagarPesagem";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const ID = "123e4567-e89b-12d3-a456-426614174000";
let root: Root;
let el: HTMLDivElement;
beforeEach(() => { apagarPesagem.mockReset(); refresh.mockReset(); el = document.createElement("div"); document.body.appendChild(el); root = createRoot(el); });
afterEach(() => { act(() => root.unmount()); el.remove(); vi.unstubAllGlobals(); });

const clicar = async () => {
  act(() => root.render(createElement(ApagarPesagem, { id: ID, dia: "2 de dezembro de 2026" })));
  await act(async () => { el.querySelector("button")!.click(); await new Promise((r) => setTimeout(r, 0)); });
};

describe("ApagarPesagem", () => {
  it("pede confirmação com o dia e não apaga se a pessoa desiste", async () => {
    const confirmar = vi.fn(() => false);
    vi.stubGlobal("confirm", confirmar);
    await clicar();
    expect(confirmar).toHaveBeenCalledWith("Apagar a pesagem de 2 de dezembro de 2026? As linhas que você escreveu nela somem. Não dá para desfazer.");
    expect(apagarPesagem).not.toHaveBeenCalled();
  });

  it("confirmado, apaga e recarrega a página", async () => {
    vi.stubGlobal("confirm", () => true);
    apagarPesagem.mockResolvedValue({ ok: true });
    await clicar();
    expect(apagarPesagem).toHaveBeenCalledWith(ID);
    expect(refresh).toHaveBeenCalled();
  });

  it("mostra o erro da ação", async () => {
    vi.stubGlobal("confirm", () => true);
    apagarPesagem.mockResolvedValue({ ok: false, erro: "A pesagem de hoje fica na balança até o dia virar." });
    await clicar();
    expect(el.querySelector('[role="alert"]')?.textContent).toBe("A pesagem de hoje fica na balança até o dia virar.");
    expect(refresh).not.toHaveBeenCalled();
  });
});
