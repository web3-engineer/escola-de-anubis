import { beforeEach, describe, expect, it, vi } from "vitest";

const exigirAdmin = vi.fn();
const rpc = vi.fn();
const rpcServico = vi.fn();
const gerarLinkCurto = vi.fn();
let cred: { appId: string; segredo: string } | null = null;

vi.mock("@/lib/sessao", () => ({ exigirAdmin: () => exigirAdmin() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ criarClienteAdmin: () => ({ rpc: (...a: unknown[]) => rpcServico(...a) }) }));
vi.mock("./urlProduto", () => ({ resolverUrlProduto: async () => null }));
vi.mock("./shopee", async (original) => ({
  ...(await original<typeof import("./shopee")>()),
  credenciaisShopee: () => cred,
  criarClienteShopee: () => ({ gerarLinkCurto: (...a: unknown[]) => gerarLinkCurto(...a) }),
}));

const { ErroShopee } = await import("./shopee");
const { alternarPrograma, marcarComoPago, salvarConfigAfiliados, testarConexao } = await import("./admin");

function sessao(produto: { link: string } | null = { link: "https://s.shopee.com.br/abc" }) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: produto, error: null });
  const cadeia = { select: () => cadeia, eq: () => cadeia, order: () => cadeia, limit: () => cadeia, maybeSingle };
  exigirAdmin.mockResolvedValue({ supabase: { rpc, from: () => cadeia }, user: { id: "admin" } });
}
const form = (o: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(o)) f.set(k, v);
  return f;
};

beforeEach(() => {
  vi.clearAllMocks();
  cred = { appId: "1", segredo: "s" };
  rpc.mockResolvedValue({ data: null, error: null });
  rpcServico.mockResolvedValue({ data: null, error: null });
  sessao();
});

describe("testarConexao", () => {
  it("sem credenciais avisa", async () => {
    cred = null;
    expect(await testarConexao()).toEqual({ erro: "As credenciais da Shopee não estão no servidor." });
  });
  it("sem produto publicado avisa", async () => {
    sessao(null);
    expect(await testarConexao()).toEqual({ erro: "Publique ao menos um produto na Loja para testar." });
  });
  it("conexão boa registra o teste", async () => {
    gerarLinkCurto.mockResolvedValue("https://s.shopee.com.br/teste");
    expect(await testarConexao()).toEqual({ ok: "Conexão funcionando: a Shopee gerou um link de teste." });
    expect(gerarLinkCurto).toHaveBeenCalledWith("https://s.shopee.com.br/abc", ["ESCOLATESTE"]);
    expect(rpcServico).toHaveBeenCalledWith("afiliados_registrar_conexao");
  });
  it("recusa da Shopee não registra", async () => {
    gerarLinkCurto.mockRejectedValue(new ErroShopee("x"));
    expect(await testarConexao()).toEqual({ erro: "A Shopee recusou: x" });
    expect(rpcServico).not.toHaveBeenCalled();
  });
});

describe("salvarConfigAfiliados", () => {
  it("confere a porcentagem e o mínimo", async () => {
    expect(await salvarConfigAfiliados({}, form({ porcentagem: "0", minimo: "50" }))).toEqual({ erro: "Porcentagem entre 1 e 100." });
    expect(await salvarConfigAfiliados({}, form({ porcentagem: "40", minimo: "abc" }))).toEqual({ erro: "Mínimo inválido." });
    expect(rpc).not.toHaveBeenCalled();
  });
  it("grava em centavos", async () => {
    expect(await salvarConfigAfiliados({}, form({ porcentagem: "40", minimo: "20,00" }))).toEqual({ ok: "Configurações salvas. Valem para vendas novas." });
    expect(rpc).toHaveBeenCalledWith("afiliados_config_salvar", { p_porcentagem: 40, p_minimo_centavos: 2000 });
  });
});

describe("alternarPrograma e marcarComoPago", () => {
  it("sem conexão testada não abre", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "afiliados_sem_conexao" } });
    expect(await alternarPrograma(true)).toEqual({ erro: "Teste a conexão antes de abrir o programa." });
  });
  it("saldo que mudou é recusado", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "afiliados_valor_mudou" } });
    expect(await marcarComoPago("6f1c2a3e-1b2c-4d5e-8f90-123456789abc", 6000)).toEqual({
      erro: "O saldo mudou desde que a lista foi aberta. Recarregue a página e confira o valor.",
    });
  });
  it("paga com o valor exato", async () => {
    rpc.mockResolvedValue({ data: "pag-1", error: null });
    expect(await marcarComoPago("6f1c2a3e-1b2c-4d5e-8f90-123456789abc", 6000)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("afiliados_marcar_pago", { p_afiliado: "6f1c2a3e-1b2c-4d5e-8f90-123456789abc", p_valor: 6000 });
  });
});
