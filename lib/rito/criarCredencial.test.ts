import { beforeEach, expect, it, vi } from "vitest";

const f = vi.hoisted(() => ({ criar: vi.fn(), atualizar: vi.fn(), entrar: vi.fn(), apagar: vi.fn(), rpcAdmin: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "ANUBIS-X" }), set() {}, delete() {} }) }));
vi.mock("next/navigation", () => ({
  redirect: (para: string) => {
    throw new Error(`ir:${para}`);
  },
}));
vi.mock("@/lib/desperto/perguntas.servidor", () => ({ lerPerguntas: vi.fn() }));
vi.mock("@/lib/rito/fraseInicial.servidor", () => ({ AVISO_FRASE: "" }));
vi.mock("@/lib/rito/aposLogin", () => ({ aposLogin: vi.fn() }));
vi.mock("@/lib/sessao", () => ({ obterSessao: vi.fn() }));
vi.mock("@/lib/supabase/servidor", () => ({ criarClienteServidor: async () => ({ rpc: async () => ({ data: true }), auth: { signInWithPassword: f.entrar } }) }));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({
    auth: { admin: { createUser: f.criar, deleteUser: f.apagar } },
    rpc: f.rpcAdmin,
    from: (tabela: string) => ({ update: (dados: unknown) => ({ eq: (coluna: string, id: string) => f.atualizar(tabela, dados, coluna, id) }) }),
  }),
}));

import { criarCredencial } from "@/app/rito/acoes";

const enviar = (nome: string) => {
  const form = new FormData();
  for (const [k, v] of Object.entries({ nome, senha: "segredo-123", repetir: "segredo-123" })) form.set(k, v);
  return criarCredencial({}, form);
};

beforeEach(() => {
  Object.values(f).forEach((m) => m.mockReset());
  f.criar.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  f.rpcAdmin.mockResolvedValue({ data: true });
  f.atualizar.mockResolvedValue({ error: null });
  f.entrar.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
});

it("um nome só: vira o nome que a tribo vê e o codinome com que se entra", async () => {
  await expect(enviar("  Iara   Luz ")).rejects.toThrow("ir:/rito/nascimento");
  expect(f.criar).toHaveBeenCalledWith(expect.objectContaining({ email: "iara.luz@membros.anubis.invalid" }));
  expect(f.atualizar).toHaveBeenCalledWith("profiles", { nome_exibicao: "Iara Luz" }, "id", "u1");
  expect(f.entrar).toHaveBeenCalledWith({ email: "iara.luz@membros.anubis.invalid", password: "segredo-123" });
});

it("nome com dono: o erro volta ao cartão do nome e nada é gravado", async () => {
  f.criar.mockResolvedValue({ data: { user: null }, error: { code: "email_exists", status: 422 } });
  expect(await enviar("Iara Luz")).toMatchObject({ campo: "nome", erro: expect.stringMatching(/já tem dono/) });
  expect(f.atualizar).not.toHaveBeenCalled();
});

it("se o nome não puder ser gravado, o rito segue (o cartão do nome aparece no nascimento)", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  f.atualizar.mockResolvedValue({ error: { code: "500" } });
  await expect(enviar("Iara Luz")).rejects.toThrow("ir:/rito/nascimento");
});

it("nome sem três letras de A a Z é recusado antes de criar a conta", async () => {
  expect(await enviar("Jô")).toMatchObject({ campo: "nome" });
  expect(f.criar).not.toHaveBeenCalled();
});
