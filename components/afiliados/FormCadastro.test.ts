// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
vi.mock("next/link", () => ({ default: ({ children, href, ...props }: { children: React.ReactNode; href: string }) => createElement("a", { href, ...props }, children) }));
vi.mock("@/lib/afiliados/acoes", () => ({ entrarNoPrograma: vi.fn(async () => ({})) }));

const { FormCadastro } = await import("./FormCadastro");

let el: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
function montar(props: Parameters<typeof FormCadastro>[0]) {
  el = document.createElement("div");
  document.body.appendChild(el);
  root = createRoot(el);
  act(() => root.render(createElement(FormCadastro, props)));
  return el;
}
afterEach(() => {
  act(() => root.unmount());
  el.remove();
});

describe("FormCadastro", () => {
  it("tem os quatro campos e as duas caixas obrigatórias", () => {
    const d = montar({});
    for (const nome of ["nome", "cpf", "pix_tipo", "pix_chave"]) {
      expect(d.querySelector(`[name="${nome}"]`), nome).not.toBeNull();
      expect((d.querySelector(`[name="${nome}"]`) as HTMLInputElement).required, nome).toBe(true);
    }
    expect((d.querySelector('[name="cpf"]') as HTMLInputElement).inputMode).toBe("numeric");
    for (const nome of ["termos", "dados"]) {
      const caixa = d.querySelector(`input[type="checkbox"][name="${nome}"]`) as HTMLInputElement;
      expect(caixa, nome).not.toBeNull();
      expect(caixa.required).toBe(true);
    }
    expect(d.querySelector('a[href="/afiliados/termos"]')?.textContent).toBe("Termos do Programa de Afiliados");
    expect(d.textContent).toContain("A chave precisa estar no seu nome.");
    expect(d.textContent).toContain("Concluir cadastro");
  });

  it("quem volta encontra os dados anteriores", () => {
    const d = montar({ inicial: { nome: "Ana Maria Souza", cpf: "52998224725", pixTipo: "cpf", pixChave: "52998224725" } });
    expect((d.querySelector('[name="nome"]') as HTMLInputElement).value).toBe("Ana Maria Souza");
    expect((d.querySelector('[name="pix_tipo"]') as HTMLSelectElement).value).toBe("cpf");
  });

  it("mostra o erro e devolve o que foi digitado", () => {
    const d = montar({ estadoInicial: { erro: "Confira o CPF: os números não batem.", campos: { nome: "Ana Souza", cpf: "123", pix_tipo: "email", pix_chave: "a@b.co", termos: "on", dados: "" } } });
    expect(d.querySelector('[role="alert"]')?.textContent).toBe("Confira o CPF: os números não batem.");
    expect((d.querySelector('[name="cpf"]') as HTMLInputElement).value).toBe("123");
    expect((d.querySelector('[name="pix_chave"]') as HTMLInputElement).value).toBe("a@b.co");
    // O aceite já dado continua marcado; o que a pessoa não deu nunca aparece marcado.
    expect((d.querySelector('[name="termos"]') as HTMLInputElement).checked).toBe(true);
    expect((d.querySelector('[name="dados"]') as HTMLInputElement).checked).toBe(false);
  });
});
