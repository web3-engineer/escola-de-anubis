import { beforeEach, describe, expect, it, vi } from "vitest";

const jwt = (sub: string) => `x.${Buffer.from(JSON.stringify({ sub })).toString("base64url")}.y`;
const ordem: string[] = [];
let sessao: { access_token: string } | null;
let responder: (v: unknown) => void;
const getUser = vi.fn((token: string) => {
  ordem.push(`conferir ${token === sessao?.access_token}`);
  return new Promise((r) => (responder = r));
});
const single = vi.fn(async () => {
  ordem.push("perfil");
  return { data: { id: "u1", papel: "membro", rito_etapa: "completo" } };
});
const eq = vi.fn(() => ({ single }));
vi.mock("@/lib/supabase/servidor", () => ({
  criarClienteServidor: async () => ({
    auth: { getSession: async () => ({ data: { session: sessao } }), getUser },
    from: () => ({ select: () => ({ eq }) }),
  }),
}));
import { obterSessao } from "./sessao";

beforeEach(() => {
  ordem.length = 0;
  vi.clearAllMocks();
  sessao = { access_token: jwt("u1") };
});

describe("obterSessao", () => {
  it("confere a conta e lê o perfil ao mesmo tempo: uma espera só até o banco", async () => {
    const s = obterSessao();
    await vi.waitFor(() => expect(ordem).toEqual(["conferir true", "perfil"]));
    responder({ data: { user: { id: "u1" } } });
    expect(await s).toMatchObject({ user: { id: "u1" }, perfil: { id: "u1" } });
    expect(eq).toHaveBeenCalledWith("id", "u1");
  });

  it("conta não reconhecida pelo servidor: não há sessão, mesmo com perfil lido", async () => {
    const s = obterSessao();
    await vi.waitFor(() => expect(getUser).toHaveBeenCalled());
    responder({ data: { user: null } });
    expect(await s).toBeNull();
  });

  it("a conta conferida é outra: não há sessão", async () => {
    const s = obterSessao();
    await vi.waitFor(() => expect(getUser).toHaveBeenCalled());
    responder({ data: { user: { id: "u2" } } });
    expect(await s).toBeNull();
  });

  it("sem sessão ou com bilhete estragado: null, sem ir ao banco", async () => {
    sessao = null;
    expect(await obterSessao()).toBeNull();
    sessao = { access_token: "estragado" };
    expect(await obterSessao()).toBeNull();
    expect(getUser).not.toHaveBeenCalled();
    expect(single).not.toHaveBeenCalled();
  });
});
