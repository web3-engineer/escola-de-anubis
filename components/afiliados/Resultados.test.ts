// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { describe, expect, it } from "vitest";
import { Resultados, estadoExibido } from "./Resultados";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function render(props: Parameters<typeof Resultados>[0]) {
  const el = document.createElement("div");
  const root = createRoot(el);
  act(() => root.render(createElement(Resultados, props)));
  const texto = el.textContent ?? "";
  act(() => root.unmount());
  return texto;
}

const vazio = { saldo: { liberado: 0, aConfirmar: 0 }, cliques: [], vendas: [], ajustes: [], pagamentos: [] };

describe("estadoExibido", () => {
  it("cancelada vence, depois paga, depois liberada", () => {
    expect(estadoExibido({ estado: "liberada", pagamento_id: "p1" })).toBe("Paga");
    expect(estadoExibido({ estado: "cancelada", pagamento_id: "p1" })).toBe("Cancelada");
    expect(estadoExibido({ estado: "liberada", pagamento_id: null })).toBe("Liberada");
    expect(estadoExibido({ estado: "a_confirmar", pagamento_id: null })).toBe("A confirmar");
  });
});

describe("Resultados", () => {
  it("listas vazias têm frase curta", () => {
    const t = render(vazio);
    expect(t).toContain("Nenhuma venda ainda.");
    expect(t).toContain("Nenhum clique ainda.");
    expect(t).toContain("Nenhum pagamento ainda.");
  });

  it("mostra saldo, vendas, descontos e pagamentos", () => {
    const t = render({
      saldo: { liberado: 123456, aConfirmar: 500 },
      cliques: [{ produto: "Incenso Nirvana", cliques: 12 }],
      vendas: [
        { id: "v1", compraEm: "2026-12-05T15:00:00Z", item: "Vela de Mel", produtoDoLink: "Incenso Nirvana", itemDoLink: false, valor: 270, estado: "liberada", pagamentoId: null },
        { id: "v2", compraEm: "2026-12-05T15:00:00Z", item: "Incenso Nirvana", produtoDoLink: "Incenso Nirvana", itemDoLink: true, valor: 450, estado: "a_confirmar", pagamentoId: null },
      ],
      ajustes: [{ id: "a1", criadoEm: "2026-12-06T15:00:00Z", motivo: "Pedido cancelado na Shopee.", valor: -20000 }],
      pagamentos: [{ id: "p1", pagoEm: "2026-12-07T15:00:00Z", valor: 6000 }],
    });
    expect(t).toContain("R$ 1.234,56");
    expect(t).toContain("R$ 5,00");
    expect(t).toContain("Incenso Nirvana");
    expect(t).toContain("12");
    expect(t).toContain("Vela de Mel");
    expect(t).toContain("pelo link de Incenso Nirvana");
    expect(t.match(/pelo link de/g)).toHaveLength(1);
    expect(t).toContain("R$ 2,70");
    expect(t).toContain("-R$ 200,00");
    expect(t).toContain("Pedido cancelado na Shopee.");
    expect(t).toContain("R$ 60,00");
    expect(t).toContain("05/12/2026");
    expect(t).not.toContain("Nenhuma venda ainda.");
  });
});
