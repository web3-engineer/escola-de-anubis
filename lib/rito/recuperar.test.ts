import { beforeEach, describe, expect, it, vi } from "vitest";
import { emailInterno } from "@/lib/rito/credencial";
import { fraseValida, gerarFrase, hashFrase, normalizarFrase } from "@/lib/rito/frase";

type Resultado = { data: unknown; error: { message: string; code?: string; status?: number } | null };
type Passo = [metodo: string, ...args: unknown[]];
type Consulta = { tabela: string; passos: Passo[] };

/** Cada `from(tabela)` vira uma consulta encadeável que anota os passos; no `await`, `responder` decide o resultado. */
const consultas: Consulta[] = [];
let responder: (c: Consulta) => Resultado = () => ({ data: null, error: null });
function from(tabela: string) {
  const c: Consulta = { tabela, passos: [] };
  consultas.push(c);
  const q: Record<string, unknown> = {
    then: (ok: (r: Resultado) => unknown, falha: (e: unknown) => unknown) => Promise.resolve(responder(c)).then(ok, falha),
  };
  for (const m of ["select", "insert", "update", "upsert", "eq", "is", "order", "limit", "maybeSingle", "single"]) {
    q[m] = (...args: unknown[]) => {
      c.passos.push([m, ...args]);
      return q;
    };
  }
  return q;
}
const doTipo = (tabela: string, metodo: string) => consultas.filter((c) => c.tabela === tabela && c.passos[0]?.[0] === metodo);
const temPasso = (c: Consulta, ...passo: unknown[]) => c.passos.some((p) => JSON.stringify(p) === JSON.stringify(passo));

const admin = {
  from,
  rpc: vi.fn(),
  auth: { signInWithPassword: vi.fn(), signOut: vi.fn(), admin: { updateUserById: vi.fn() } },
};
const servidor = { auth: { signInWithPassword: vi.fn(), signOut: vi.fn() } };
const sessao = vi.fn();

const criarAdmin = vi.fn(() => admin);
vi.mock("@/lib/supabase/admin", () => ({ criarClienteAdmin: () => criarAdmin() }));
const criarServidor = vi.fn(async () => servidor);
vi.mock("@/lib/supabase/servidor", () => ({ criarClienteServidor: () => criarServidor() }));
vi.mock("@/lib/sessao", () => ({ obterSessao: () => sessao() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }) }));
vi.mock("next/navigation", () => ({
  redirect: (para: string) => {
    throw new Error(`redirect:${para}`);
  },
}));

import { fraseAnotada, gerarFraseInicial, pedirAjuda, recuperarComFrase, trocarMinhaFrase } from "./recuperar";

const ERRO_FRASE = "Essa frase não abre nenhuma conta.";
const form = (campos: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.set(k, v);
  return f;
};

beforeEach(() => {
  consultas.length = 0;
  responder = () => ({ data: null, error: null });
  admin.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  admin.auth.signInWithPassword.mockReset();
  admin.auth.signOut.mockReset().mockResolvedValue({ error: null });
  admin.auth.admin.updateUserById.mockReset().mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  criarServidor.mockClear();
  servidor.auth.signInWithPassword.mockReset().mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  servidor.auth.signOut.mockReset().mockResolvedValue({ error: null });
  sessao.mockReset().mockResolvedValue({ supabase: servidor, user: { id: "u1" }, perfil: { codinome: "ankh", papel: "membro", suspenso: false, rito_etapa: "nascimento" } });
  criarAdmin.mockClear();
});

describe("recuperarComFrase", () => {
  const antiga = gerarFrase();
  let hashAntigo: string;
  beforeEach(async () => {
    hashAntigo = await hashFrase(antiga);
    responder = (c) => {
      if (c.tabela === "recuperacao_frases" && c.passos[0][0] === "select")
        return { data: temPasso(c, "eq", "frase_hash", hashAntigo) ? { user_id: "u1" } : null, error: null };
      if (c.tabela === "recuperacao_frases" && c.passos[0][0] === "update") return { data: [{ user_id: "u1" }], error: null };
      if (c.tabela === "profiles") return { data: { codinome: "ankh" }, error: null };
      return { data: null, error: null };
    };
  });
  const pedido = (frase: string) => form({ frase, senha: "nova-senha-123", repetir: "nova-senha-123" });
  beforeEach(() => {
    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  });

  it("frase certa (colada com maiúsculas e quebra de linha): troca a frase, troca a senha, entra e devolve codinome e frase nova", async () => {
    const colada = `  ${antiga.toUpperCase().split(" ").join("  \n")} `;
    const r = await recuperarComFrase({}, pedido(colada));

    expect(r).toEqual({ codinome: "ankh", frase: expect.any(String) });
    expect(fraseValida(r.frase!)).toBe(true);
    expect(r.frase).not.toBe(antiga);

    const [troca] = doTipo("recuperacao_frases", "update");
    expect(troca.passos[0][1]).toMatchObject({ frase_hash: await hashFrase(normalizarFrase(r.frase!)) });
    expect(temPasso(troca, "eq", "user_id", "u1")).toBe(true);
    expect(temPasso(troca, "eq", "frase_hash", hashAntigo)).toBe(true);

    expect(admin.rpc).toHaveBeenCalledWith("recuperacao_registrar", { p_chave: expect.stringMatching(/^[0-9a-f]{64}$/), p_tipo: "frase" });
    expect(admin.auth.admin.updateUserById).toHaveBeenCalledWith("u1", { password: "nova-senha-123" });
    // Sem cookies no servidor (re-renderizaria a página e perderia a frase): quem entra é o navegador.
    expect(criarServidor).not.toHaveBeenCalled();
    expect(servidor.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(servidor.auth.signOut).not.toHaveBeenCalled();
  });

  it("depois de trocar a senha, encerra todas as sessões num cliente admin próprio (entra com a senha nova e sai global)", async () => {
    await recuperarComFrase({}, pedido(antiga));
    expect(admin.auth.signInWithPassword).toHaveBeenCalledWith({ email: emailInterno("ankh"), password: "nova-senha-123" });
    expect(admin.auth.signOut).toHaveBeenCalledWith({ scope: "global" });
    const ordem = (f: { mock: { invocationCallOrder: number[] } }) => f.mock.invocationCallOrder[0];
    expect(ordem(admin.auth.admin.updateUserById)).toBeLessThan(ordem(admin.auth.signInWithPassword));
    expect(ordem(admin.auth.signInWithPassword)).toBeLessThan(ordem(admin.auth.signOut));
    // Um cliente novo só para isso: o token do membro não contamina o service role das outras consultas.
    const antesDoEncerrar = criarAdmin.mock.invocationCallOrder.filter((n) => n < ordem(admin.auth.signInWithPassword));
    expect(antesDoEncerrar.at(-1)).toBeGreaterThan(ordem(admin.auth.admin.updateUserById));
  });

  it("encerrar as sessões falha (entrar dá erro ou lança): a recuperação segue e registra só o código", async () => {
    const erroLog = vi.spyOn(console, "error").mockImplementation(() => {});
    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "x", code: "over_request_rate_limit", status: 429 } });
    const r1 = await recuperarComFrase({}, pedido(antiga));
    expect(r1).toEqual({ codinome: "ankh", frase: expect.any(String) });
    expect(admin.auth.signOut).not.toHaveBeenCalled();
    expect(erroLog).toHaveBeenCalledWith("[recuperacao] encerrar sessões", "over_request_rate_limit");

    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    admin.auth.signOut.mockRejectedValue(Object.assign(new Error("rede"), { code: "fetch_failed" }));
    const r2 = await recuperarComFrase({}, pedido(antiga));
    expect(r2).toEqual({ codinome: "ankh", frase: expect.any(String) });
    expect(erroLog).toHaveBeenLastCalledWith("[recuperacao] encerrar sessões", "fetch_failed");
    erroLog.mockRestore();
  });

  it("frase errada: mensagem padrão e nada muda", async () => {
    const r = await recuperarComFrase({}, pedido(gerarFrase()));
    expect(r).toEqual({ erro: ERRO_FRASE });
    expect(doTipo("recuperacao_frases", "update")).toHaveLength(0);
    expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
    expect(servidor.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("frase inválida (lixo): mensagem padrão, mas conta como tentativa", async () => {
    const r = await recuperarComFrase({}, pedido("isso não é uma frase"));
    expect(r).toEqual({ erro: ERRO_FRASE });
    expect(admin.rpc).toHaveBeenCalledTimes(1);
    expect(consultas).toHaveLength(0);
  });

  it("limite atingido: mensagem de espera sem consultar a frase", async () => {
    admin.rpc.mockResolvedValue({ data: false, error: null });
    const r = await recuperarComFrase({}, pedido(antiga));
    expect(r).toEqual({ erro: "Muitas tentativas. Espere uma hora e tente de novo." });
    expect(consultas).toHaveLength(0);
    expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
  });

  it("senhas que não conferem: erro antes de gastar tentativa", async () => {
    const r = await recuperarComFrase({}, form({ frase: antiga, senha: "nova-senha-123", repetir: "outra-senha-123" }));
    expect(r).toEqual({ erro: "As duas senhas não conferem." });
    expect(admin.rpc).not.toHaveBeenCalled();
  });

  it("corrida: outra aba já trocou a frase (update sem linha) → mensagem padrão sem trocar a senha", async () => {
    const base = responder;
    responder = (c) => (c.tabela === "recuperacao_frases" && c.passos[0][0] === "update" ? { data: [], error: null } : base(c));
    const r = await recuperarComFrase({}, pedido(antiga));
    expect(r).toEqual({ erro: ERRO_FRASE });
    expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
    expect(servidor.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it("conta sem codinome (antiga, Google): mensagem padrão e nada muda", async () => {
    const base = responder;
    responder = (c) => (c.tabela === "profiles" ? { data: { codinome: null }, error: null } : base(c));
    const r = await recuperarComFrase({}, pedido(antiga));
    expect(r).toEqual({ erro: ERRO_FRASE });
    expect(doTipo("recuperacao_frases", "update")).toHaveLength(0);
    expect(admin.auth.admin.updateUserById).not.toHaveBeenCalled();
  });

  it("falha ao trocar a senha: devolve a frase antiga ao banco", async () => {
    admin.auth.admin.updateUserById.mockResolvedValue({ data: { user: null }, error: { message: "boom" } });
    const r = await recuperarComFrase({}, pedido(antiga));
    expect(r.erro).toBe("Não consegui trocar a senha agora. Tente de novo.");
    const [, volta] = doTipo("recuperacao_frases", "update");
    expect(volta.passos[0][1]).toMatchObject({ frase_hash: hashAntigo });
    expect(admin.auth.signInWithPassword).not.toHaveBeenCalled();
    expect(admin.auth.signOut).not.toHaveBeenCalled();
  });
});

describe("pedirAjuda", () => {
  beforeEach(() => {
    responder = (c) => (c.tabela === "profiles" ? { data: [{ id: "a1" }, { id: "a2" }], error: null } : { data: null, error: null });
  });

  it("sem contato: erro, sem gravar nem gastar tentativa", async () => {
    const r = await pedirAjuda({}, form({ codinome: "ankh", contato: "   ", mensagem: "" }));
    expect(r.erro).toBe("Deixe um contato para o guardião falar com você.");
    expect(admin.rpc).not.toHaveBeenCalled();
    expect(consultas).toHaveLength(0);
  });

  it("com contato: insere o pedido e avisa os admins não suspensos", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-04T01:30:00Z")); // ainda 03/12 em São Paulo
    const r = await pedirAjuda({}, form({ codinome: "  Ankh ", contato: " Telegram @ankh ", mensagem: "" }));
    vi.useRealTimers();

    expect(r).toEqual({ ok: true });
    expect(admin.rpc).toHaveBeenCalledWith("recuperacao_registrar", { p_chave: expect.any(String), p_tipo: "pedido" });
    const [insere] = doTipo("recuperacao_pedidos", "insert");
    expect(insere.passos[0][1]).toEqual({ codinome: "ankh", contato: "Telegram @ankh", mensagem: null });

    const [busca] = doTipo("profiles", "select");
    expect(temPasso(busca, "eq", "papel", "admin")).toBe(true);
    expect(temPasso(busca, "eq", "suspenso", false)).toBe(true);

    // Insert simples, um por admin: o índice único de notificacoes é parcial e não serve de alvo para ON CONFLICT.
    expect(doTipo("notificacoes", "upsert")).toHaveLength(0);
    const avisos = doTipo("notificacoes", "insert");
    expect(avisos.map((c) => c.passos)).toEqual(
      ["a1", "a2"].map((id) => [
        [
          "insert",
          {
            user_id: id,
            tipo: "recuperacao",
            titulo: "Pedido de acesso",
            corpo: expect.any(String),
            href: "/admin/membros#pedidos",
            dia: "2026-12-03",
          },
        ],
      ]),
    );
  });

  it("admin já avisado hoje (23505) não impede o aviso do próximo nem derruba o pedido", async () => {
    const base = responder;
    responder = (c) =>
      c.tabela === "notificacoes" && (c.passos[0][1] as { user_id?: string }).user_id === "a1"
        ? { data: null, error: { message: "duplicate key", code: "23505" } }
        : base(c);
    const erroLog = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await pedirAjuda({}, form({ contato: "WhatsApp 11 99999-0000" }))).toEqual({ ok: true });
    expect(doTipo("notificacoes", "insert").map((c) => (c.passos[0][1] as { user_id: string }).user_id)).toEqual(["a1", "a2"]);
    expect(erroLog).not.toHaveBeenCalled();
    erroLog.mockRestore();
  });

  it("outro erro no aviso: registra só o código e não derruba o pedido", async () => {
    const base = responder;
    responder = (c) => (c.tabela === "notificacoes" ? { data: null, error: { message: "boom", code: "42P10" } } : base(c));
    const erroLog = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await pedirAjuda({}, form({ contato: "WhatsApp 11 99999-0000" }))).toEqual({ ok: true });
    expect(doTipo("notificacoes", "insert")).toHaveLength(2);
    expect(erroLog).toHaveBeenCalledWith("[recuperacao] aviso aos admins", "42P10");
    erroLog.mockRestore();
  });

  it("limite atingido: não grava", async () => {
    admin.rpc.mockResolvedValue({ data: false, error: null });
    const r = await pedirAjuda({}, form({ contato: "Telegram @ankh" }));
    expect(r.erro).toMatch(/^Muitos pedidos/);
    expect(consultas).toHaveLength(0);
  });
});

describe("gerarFraseInicial", () => {
  it("já tem frase: jaTem, sem gravar", async () => {
    responder = () => ({ data: { user_id: "u1" }, error: null });
    expect(await gerarFraseInicial()).toEqual({ jaTem: true });
    expect(doTipo("recuperacao_frases", "insert")).toHaveLength(0);
  });

  it("não tem: gera, grava só o hash e devolve a frase", async () => {
    const r = await gerarFraseInicial();
    expect(fraseValida(r.frase!)).toBe(true);
    const [insere] = doTipo("recuperacao_frases", "insert");
    expect(insere.passos[0][1]).toEqual({ user_id: "u1", frase_hash: await hashFrase(r.frase!) });
  });

  it("insert em conflito (outra aba gerou antes): jaTem", async () => {
    responder = (c) => (c.passos[0][0] === "insert" ? { data: null, error: { message: "dup", code: "23505" } } : { data: null, error: null });
    expect(await gerarFraseInicial()).toEqual({ jaTem: true });
  });

  it("sem sessão: manda entrar", async () => {
    sessao.mockResolvedValue(null);
    await expect(gerarFraseInicial()).rejects.toThrow("redirect:/rito/entrar");
  });

  it("rito completo: não gera (frase nova só em Minha conta, com a senha) e manda para a conta", async () => {
    sessao.mockResolvedValue({ supabase: servidor, user: { id: "u1" }, perfil: { codinome: "ankh", papel: "membro", suspenso: false, rito_etapa: "completo" } });
    expect(await gerarFraseInicial()).toEqual({ irParaConta: true });
    expect(doTipo("recuperacao_frases", "insert")).toHaveLength(0);
  });

  it("conta antiga que completou o rito agora (há aviso recente do servidor): gera, e o aviso só se cumpre em “Anotei”", async () => {
    sessao.mockResolvedValue({ supabase: servidor, user: { id: "u1", created_at: "2026-01-01T00:00:00Z" }, perfil: { codinome: "ankh", papel: "membro", suspenso: false, rito_etapa: "completo" } });
    responder = (c) => ({ data: c.tabela === "notificacoes" ? { criada_em: new Date(Date.now() - 60_000).toISOString() } : null, error: null });
    expect(fraseValida((await gerarFraseInicial()).frase!)).toBe(true);
    expect(doTipo("notificacoes", "update")).toHaveLength(0);
    await fraseAnotada();
    const [marca] = doTipo("notificacoes", "update");
    expect(temPasso(marca, "eq", "user_id", "u1") && temPasso(marca, "eq", "href", "/conta#frase")).toBe(true);
  });

  it("rito completo há pouco, em conta nova e sem frase: gera (a frase vem depois da revelação)", async () => {
    sessao.mockResolvedValue({ supabase: servidor, user: { id: "u1", created_at: new Date(Date.now() - 600_000).toISOString() }, perfil: { codinome: "ankh", papel: "membro", suspenso: false, rito_etapa: "completo" } });
    expect(fraseValida((await gerarFraseInicial()).frase!)).toBe(true);
  });

  it("sem codinome: não gera", async () => {
    sessao.mockResolvedValue({ supabase: servidor, user: { id: "u1" }, perfil: { codinome: null, papel: "membro", suspenso: false, rito_etapa: "nascimento" } });
    expect(await gerarFraseInicial()).toEqual({ irParaConta: true });
    expect(consultas).toHaveLength(0);
  });
});

describe("trocarMinhaFrase", () => {
  it("senha errada: erro e nenhum upsert", async () => {
    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "Invalid login credentials", status: 400 } });
    expect(await trocarMinhaFrase("errada-123")).toEqual({ erro: "A senha atual não confere." });
    expect(admin.auth.signInWithPassword).toHaveBeenCalledWith({ email: "ankh@membros.anubis.invalid", password: "errada-123" });
    expect(doTipo("recuperacao_frases", "upsert")).toHaveLength(0);
  });

  it("limite do Auth (429): pede para esperar", async () => {
    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: null }, error: { message: "rate", status: 429 } });
    expect((await trocarMinhaFrase("qualquer-1")).erro).toMatch(/^Muitas tentativas/);
    expect(doTipo("recuperacao_frases", "upsert")).toHaveLength(0);
  });

  it("senha certa: grava o hash novo e devolve a frase", async () => {
    admin.auth.signInWithPassword.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    const r = await trocarMinhaFrase("certa-1234");
    expect(fraseValida(r.frase!)).toBe(true);
    const [grava] = doTipo("recuperacao_frases", "upsert");
    expect(grava.passos[0][1]).toMatchObject({ user_id: "u1", frase_hash: await hashFrase(r.frase!) });
    expect(grava.passos[0][2]).toEqual({ onConflict: "user_id" });
    expect(admin.auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("sem codinome: erro, sem conferir senha", async () => {
    sessao.mockResolvedValue({ supabase: servidor, user: { id: "u1" }, perfil: { codinome: null } });
    expect((await trocarMinhaFrase("certa-1234")).erro).toBeTruthy();
    expect(admin.auth.signInWithPassword).not.toHaveBeenCalled();
  });
});
