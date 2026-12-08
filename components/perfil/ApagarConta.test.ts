import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/pwa/RegistrarSW", () => ({ limparCacheLocal: () => {} }));
vi.mock("@/lib/perfil/aparelho", () => ({ limparDadosDoAparelho: () => {} }));
vi.mock("@/lib/perfil/acoes", () => ({ apagarConta: async () => ({}) }));

const { ApagarConta } = await import("./ApagarConta");

const AVISO =
  "Você participa do Programa de Afiliados. Ao apagar a conta, seu nome completo, CPF, chave Pix e o histórico de vendas ficam guardados por 5 anos depois do último pagamento, por obrigação fiscal. O saldo liberado será pago na chave Pix cadastrada, mesmo abaixo do mínimo.";

describe("ApagarConta", () => {
  it("afiliado vê o aviso de guarda fiscal antes da confirmação", () => {
    const html = renderToStaticMarkup(createElement(ApagarConta, { afiliado: true }));
    expect(html).toContain(AVISO);
    expect(html.indexOf(AVISO)).toBeLessThan(html.indexOf('id="confirmacao"'));
  });
  it("quem não é afiliado não vê o aviso", () => {
    expect(renderToStaticMarkup(createElement(ApagarConta))).not.toContain("Programa de Afiliados");
  });
});
