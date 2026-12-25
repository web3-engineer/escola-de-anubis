import { beforeEach, describe, expect, it, vi } from "vitest";

const exigirAdmin = vi.fn();
const rpc = vi.fn();
const rpcServico = vi.fn();
const gerarLinkCurto = vi.fn();
let cred: { appId: string; segredo: string } | null = null;

vi.mock("@/lib/sessao", () => ({ exigirAdmin: () => exigirAdmin() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ criarClienteAdmin: () => ({ rpc: (...a: unknown[]) => rpcServico(...a) }) }));
const resolver = vi.fn();
vi.mock("./urlProduto", () => ({ resolverUrlProduto: (...a: unknown[]) => resolver(...a) }));
vi.mock("./shopee", async (original) => ({
  ...(await original<typeof import("./shopee")>()),
  credenciaisShopee: () => cred,
  criarClienteShopee: () => ({ gerarLinkCurto: (...a: unknown[]) => gerarLinkCurto(...a) }),
}));

const { ErroShopee } = await import("./shopee");
const { alternarPrograma, marcarComoPago, salvarConfigAfiliados, testarConexao } = await import("./admin");

function sessao(produto: { nome: string; link: string } | null = { nome: "Incenso", link: "https://s.shopee.com.br/abc" }) {
  const maybeSingle = vi.fn().mockResolvedValue({ data: produto, error: null });
  const cadeia = { select: () => cadeia, eq: () => cadeia, is: () => cadeia, like: () => cadeia, order: () => cadeia, limit: () => cadeia, maybeSingle };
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
  resolver.mockResolvedValue("https://shopee.com.br/product/1/2");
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
    expect(await testarConexao()).toEqual({ erro: "Publique ao menos um produto da Shopee em Recomendações para testar." });
  });
  it("conexão boa registra o teste", async () => {
    gerarLinkCurto.mockResolvedValue("https://s.shopee.com.br/teste");
    expect(await testarConexao()).toEqual({ ok: "Conexão funcionando: a Shopee gerou um link de teste." });
    expect(gerarLinkCurto).toHaveBeenCalledWith("https://shopee.com.br/product/1/2", ["ESCOLATESTE"]);
    expect(rpcServico).toHaveBeenCalledWith("afiliados_registrar_conexao");
  });
  it("endereço que não leva a um produto avisa qual é, sem chamar a Shopee", async () => {
    resolver.mockResolvedValue(null);
    expect(await testarConexao()).toEqual({ erro: "O link do produto “Incenso” não abriu uma página de produto na Shopee. Confira o link dele em Recomendações e tente de novo." });
    expect(gerarLinkCurto).not.toHaveBeenCalled();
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
  const ID = "6f1c2a3e-1b2c-4d5e-8f90-123456789abc";
  it("saldo que mudou é recusado e a tela sabe o porquê", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "afiliados_valor_mudou" } });
    expect(await marcarComoPago(ID, 6000, 0)).toEqual({ erro: "O saldo mudou desde que a lista foi aberta. Nada foi registrado.", mudou: true });
  });
  it("pagamento já registrado é avisado", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "afiliados_ja_registrado" } });
    expect(await marcarComoPago(ID, 6000, 0, true)).toEqual({ erro: "Já existe um pagamento registrado depois que esta lista foi aberta. Recarregue a página." });
  });
  it("paga com o valor exato", async () => {
    rpc.mockResolvedValue({ data: "pag-1", error: null });
    expect(await marcarComoPago(ID, 6000, 2)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("afiliados_marcar_pago", { p_afiliado: ID, p_valor: 6000, p_pagamentos: 2, p_ja_enviado: false });
  });
  it("registra o Pix que já saiu", async () => {
    rpc.mockResolvedValue({ data: "pag-1", error: null });
    expect(await marcarComoPago(ID, 6000, 2, true)).toEqual({});
    expect(rpc).toHaveBeenCalledWith("afiliados_marcar_pago", { p_afiliado: ID, p_valor: 6000, p_pagamentos: 2, p_ja_enviado: true });
  });
});
