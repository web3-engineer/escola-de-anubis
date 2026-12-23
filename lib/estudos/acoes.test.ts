import { beforeEach, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));
const sb = { rpc: vi.fn(async () => ({ data: 3, error: null })), from: () => ({ insert: () => ({ select: () => ({ single: async () => ({ data: { id: "x" }, error: null }) }) }) }) };
vi.mock("@/lib/sessao", () => ({ exigirAdmin: async () => ({ supabase: sb }), exigirMembro: vi.fn() }));
const { salvarEstudo } = await import("./acoes");
beforeEach(() => sb.rpc.mockClear());
const estudo = { id: "", titulo: "Os sete princípios", descricao: "", conteudo: "", tipo: "leitura" as const, youtube: "", ordem: 0, publicado: true, avisar: true, etapas: [{ id: "e-1", tipo: "livro" as const, alvo: "kybalion", texto: "" }] };

it("publica com um livro da Biblioteca e conta quem foi avisado", async () => {
  expect(await salvarEstudo(estudo)).toEqual({ ok: true, avisados: 3 });
  expect(sb.rpc).toHaveBeenCalledWith("avisar_estudo", { p_id: "x" });
});
it("rascunho e publicação sem aviso não chamam ninguém", async () => {
  expect(await salvarEstudo({ ...estudo, publicado: false })).toEqual({ ok: true, avisados: 0 });
  expect(await salvarEstudo({ ...estudo, avisar: false })).toEqual({ ok: true, avisados: 0 });
  expect(sb.rpc).not.toHaveBeenCalled();
});
it("não publica estudo vazio, livro de fora nem vídeo sem link", async () => {
  expect(await salvarEstudo({ ...estudo, etapas: [] })).toMatchObject({ ok: false });
  expect(await salvarEstudo({ ...estudo, etapas: [{ ...estudo.etapas[0]!, alvo: "livro-de-fora" }] })).toMatchObject({ ok: false, erro: "Escolha o livro da etapa 1." });
  expect(await salvarEstudo({ ...estudo, tipo: "video" })).toMatchObject({ ok: false });
});
