import { describe, expect, it } from "vitest";
import { botaoPadrao, deLinha, validarProduto, type LinhaProduto } from "./produto";

const linha: LinhaProduto = {
  id: "7d1f4f7e-1111-4222-8333-444455556666",
  legado_id: "23693612773",
  nome: "Kit de gráficos",
  categoria: "Radiestesia",
  descricao: "Gráficos em MDF.",
  link: "https://s.shopee.com.br/9AQRzfMDCm",
  botao: null,
  imagens: ["https://cdn.exemplo.com/a.webp", "https://cdn.exemplo.com/b.webp"],
  publicado: true,
  ordem: 3, vendedor: null, preco_centavos: null, barrado: false,
};

describe("produto da loja", () => {
  it("mantém o id antigo para os links /loja?produto= já enviados", () => {
    expect(deLinha(linha).id).toBe("23693612773");
    expect(deLinha({ ...linha, legado_id: null }).id).toBe(linha.id);
  });

  it("usa a primeira foto como capa e todas como galeria", () => {
    const p = deLinha(linha);
    expect(p.imagem).toBe("https://cdn.exemplo.com/a.webp");
    expect(p.galeria).toEqual(linha.imagens);
    expect(deLinha({ ...linha, imagens: [] }).imagem).toBeNull();
  });

  it("escolhe o texto do botão pelo link quando não há texto próprio", () => {
    expect(botaoPadrao("https://s.shopee.com.br/x")).toBe("Ver na Shopee");
    expect(botaoPadrao("https://shopee.com.br/produto-i.1.2")).toBe("Ver na Shopee");
    expect(botaoPadrao("https://loja.exemplo.com/p")).toBe("Ver na loja");
    expect(botaoPadrao("https://shopee.com.br.golpe.com/p")).toBe("Ver na loja");
    expect(deLinha(linha).botao).toBe("Ver na Shopee");
    expect(deLinha({ ...linha, botao: "Comprar" }).botao).toBe("Comprar");
  });

  it("valida e limpa o que o painel envia", () => {
    const ok = validarProduto({ nome: "  Vela  ", categoria: "Velas", descricao: "", link: "https://loja.exemplo.com/v", botao: "", imagens: ["https://cdn.exemplo.com/v.webp"], publicado: true, ordem: 2 });
    expect(ok).toEqual({ ok: true, dados: { nome: "Vela", categoria: "Velas", descricao: "", link: "https://loja.exemplo.com/v", botao: null, imagens: ["https://cdn.exemplo.com/v.webp"], publicado: true, ordem: 2 } });
  });

  it("recusa link sem https, foto que não é endereço https, nome vazio e fotos demais", () => {
    const base = { nome: "Vela", categoria: "Velas", descricao: "", link: "https://loja.exemplo.com", botao: "", imagens: [], publicado: false, ordem: 0 };
    expect(validarProduto({ ...base, link: "http://loja.exemplo.com" }).ok).toBe(false);
    expect(validarProduto({ ...base, imagens: ["javascript:alert(1)"] }).ok).toBe(false);
    expect(validarProduto({ ...base, nome: "   " }).ok).toBe(false);
    expect(validarProduto({ ...base, imagens: Array.from({ length: 11 }, (_, i) => `https://cdn.exemplo.com/${i}.webp`) }).ok).toBe(false);
  });

  it("aceita foto do armazenamento da Escola mesmo sem https (Supabase local), e só ela", () => {
    const base = { nome: "Vela", categoria: "Velas", descricao: "", link: "https://loja.exemplo.com", botao: "", publicado: true, ordem: 0 };
    const propria = "http://127.0.0.1:54321/storage/v1/object/public/loja/produtos/a.png";
    const r = validarProduto({ ...base, imagens: [propria] }, "http://127.0.0.1:54321/storage/v1/object/public/loja/");
    expect(r.ok && r.dados.imagens).toEqual([propria]);
    expect(validarProduto({ ...base, imagens: [propria] }).ok).toBe(false);
    expect(validarProduto({ ...base, imagens: ["http://outro.exemplo.com/a.png"] }, "http://127.0.0.1:54321/storage/v1/object/public/loja/").ok).toBe(false);
  });

  it("não publica produto sem foto", () => {
    const r = validarProduto({ nome: "Vela", categoria: "Velas", descricao: "", link: "https://loja.exemplo.com", botao: "", imagens: [], publicado: true, ordem: 0 });
    expect(r).toEqual({ ok: false, erro: "Adicione ao menos uma foto antes de publicar." });
  });
});
