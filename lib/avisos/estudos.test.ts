import { expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { prontosParaChamar, type AvisoPendente } from "./estudos";

const aviso = (user_id: string): AvisoPendente => ({ id: `n-${user_id}`, user_id, titulo: "t", corpo: "c", href: "/caminho" });
const h = (fuso_iana: string) => ({ fuso_iana, silencio_inicio: "22:00:00", silencio_fim: "08:00:00" });
const quem = (agora: string, horarios: Map<string, ReturnType<typeof h>>, suspensos = new Set<string>()) =>
  prontosParaChamar(new Date(agora), [aviso("a"), aviso("b")], horarios, new Set(["a", "b"]), suspensos).map((x) => x.user_id);

it("respeita o silêncio de cada fuso", () => {
  // 10h em São Paulo, 22h em Tóquio.
  expect(quem("2026-12-23T13:00:00Z", new Map([["a", h("America/Sao_Paulo")], ["b", h("Asia/Tokyo")]]))).toEqual(["a"]);
});
it("sem preferências, vale o silêncio padrão de São Paulo", () => {
  expect(quem("2026-12-23T13:00:00Z", new Map())).toEqual(["a", "b"]);
  expect(quem("2026-12-24T02:00:00Z", new Map())).toEqual([]);
});
it("não chama conta suspensa nem quem não tem aparelho", () => {
  expect(quem("2026-12-23T13:00:00Z", new Map(), new Set(["a"]))).toEqual(["b"]);
  expect(prontosParaChamar(new Date("2026-12-23T13:00:00Z"), [aviso("a")], new Map(), new Set(), new Set())).toEqual([]);
});
