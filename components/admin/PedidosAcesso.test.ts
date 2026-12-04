import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";

vi.mock("@/lib/admin/pedidos", () => ({ resolverPedido: () => undefined }));
vi.mock("@/components/admin/BotaoNovaSenha", () => ({ BotaoNovaSenha: () => createElement("span", null, "nova-senha") }));

import { PedidosAcesso } from "./PedidosAcesso";

const pedido = { id: "p1", codinome: "ankh", contato: "x".repeat(120), mensagem: "perdi tudo", criado_em: "2026-12-04T01:30:00+00:00" };

it("lembra de confirmar a pessoa, quebra contato longo e data no fuso de São Paulo", () => {
  const html = renderToStaticMarkup(createElement(PedidosAcesso, { pedidos: [pedido], membros: [{ id: "u1", codinome: "ankh" }] }));
  expect(html).toContain("confirme que é mesmo a pessoa");
  expect(html).toMatch(/class="[^"]*min-w-0[^"]*break-words[^"]*">x{120}</);
  expect(html).toContain("03/12/2026");
  expect(html).not.toContain("2026-12-04");
  expect(html).toContain("nova-senha");
});
