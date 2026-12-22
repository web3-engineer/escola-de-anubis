import { beforeEach, expect, it, vi } from "vitest";

const inserir = vi.fn();
const sessao = vi.fn();
vi.mock("@/lib/supabase/admin", () => ({ criarClienteAdmin: () => ({ from: () => ({ insert: inserir }) }) }));
vi.mock("@/lib/sessao", () => ({ obterSessao: () => sessao() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
import { avisarInstalar } from "./instalar";

const membro = (id: string, extra = {}) => ({ user: { id }, perfil: { rito_etapa: "completo", suspenso: false, ...extra } });
beforeEach(() => {
  inserir.mockReset().mockResolvedValue({ error: null });
  sessao.mockReset().mockResolvedValue(membro("u1"));
});

it("um convite só por pessoa: o id é sempre o mesmo, é um UUID e muda de pessoa para pessoa", async () => {
  await avisarInstalar();
  await avisarInstalar();
  sessao.mockResolvedValue(membro("u2"));
  await avisarInstalar();
  const [a, b, c] = inserir.mock.calls.map(([n]) => n.id as string);
  expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(b).toBe(a);
  expect(c).not.toBe(a);
});
it("já deixado: segue em silêncio; banco fora: lança, para o aparelho tentar de novo depois", async () => {
  inserir.mockResolvedValue({ error: { code: "23505" } });
  await expect(avisarInstalar()).resolves.toBeUndefined();
  inserir.mockResolvedValue({ error: { code: "08006" } });
  await expect(avisarInstalar()).rejects.toThrow("08006");
});
it("sem sessão, no meio do rito ou suspenso: nada", async () => {
  for (const s of [null, membro("u1", { rito_etapa: "perguntas" }), membro("u1", { suspenso: true })]) {
    sessao.mockResolvedValue(s);
    await avisarInstalar();
  }
  expect(inserir).not.toHaveBeenCalled();
});
