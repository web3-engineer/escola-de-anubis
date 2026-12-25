import { z } from "zod";

/** Produto como a vitrine e o aviso semanal usam. */
export type Produto = {
  /** Id do anúncio antigo quando existe (mantém os links /recomendacoes?produto= já enviados), senão o uuid. */
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  link: string;
  /** Texto do botão de compra, já resolvido. */
  botao: string;
  imagem: string | null;
  galeria: string[];
  /** null: o preço está no anúncio. */
  preco: number | null;
  /** null: indicação da Escola. */
  vendedor: Vendedor | null;
};

/** Quem vende, como a tribo vê. */
export type Vendedor = { user_id: string; nome: string; tipo: "pessoa" | "empresa"; cnpj: string | null };

/** Linha de public.loja_produtos. */
export type LinhaProduto = {
  id: string;
  legado_id: string | null;
  nome: string;
  categoria: string;
  descricao: string;
  link: string;
  botao: string | null;
  imagens: string[];
  publicado: boolean;
  ordem: number;
  vendedor: string | null;
  preco_centavos: number | null;
  barrado: boolean;
};

export const COLUNAS_PRODUTO = "id, legado_id, nome, categoria, descricao, link, botao, imagens, publicado, ordem, vendedor, preco_centavos, barrado";
export const MAX_FOTOS = 10;

export function botaoPadrao(link: string): string {
  try {
    const host = new URL(link).hostname.toLowerCase();
    if (host === "wa.me" || host.endsWith("whatsapp.com")) return "Chamar no WhatsApp";
    return host === "shopee.com.br" || host.endsWith(".shopee.com.br") ? "Ver na Shopee" : "Ver na loja";
  } catch {
    return "Ver na loja";
  }
}

export function deLinha(l: LinhaProduto, vendedor: Vendedor | null = null): Produto {
  return {
    id: l.legado_id ?? l.id,
    nome: l.nome,
    categoria: l.categoria,
    descricao: l.descricao,
    link: l.link,
    botao: l.botao ?? botaoPadrao(l.link),
    imagem: l.imagens[0] ?? null,
    galeria: l.imagens,
    preco: l.preco_centavos,
    vendedor,
  };
}

const https = z.string().trim().max(500).regex(/^https:\/\/\S+$/, "Use um endereço que comece com https://");

const Entrada = z.object({
  nome: z.string().trim().min(1, "Dê um nome ao produto.").max(120),
  categoria: z.string().trim().min(1, "Escolha uma categoria.").max(60),
  descricao: z.string().trim().max(600),
  link: https,
  botao: z.string().trim().max(40),
  imagens: z.array(https).max(MAX_FOTOS, `No máximo ${MAX_FOTOS} fotos.`),
  publicado: z.boolean(),
  ordem: z.number().int().min(-100000).max(100000),
});

export type EntradaProduto = z.input<typeof Entrada>;
export type DadosProduto = Omit<z.output<typeof Entrada>, "botao"> & { botao: string | null };

/**
 * Valida o que o painel envia; botão vazio vira null (usa o texto padrão pelo link).
 * `prefixoProprio`: endereço das fotos do armazenamento da Escola, aceitas mesmo sem https (Supabase local).
 */
export function validarProduto(e: EntradaProduto, prefixoProprio?: string): { ok: true; dados: DadosProduto } | { ok: false; erro: string } {
  const proprias = prefixoProprio ? e.imagens.filter((u) => u.startsWith(prefixoProprio) && /^https?:\/\/\S+$/.test(u)) : [];
  const r = Entrada.safeParse({ ...e, imagens: e.imagens.map((u) => (proprias.includes(u) ? u.replace(/^http:/, "https:") : u)) });
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Confira os campos." };
  if (r.data.publicado && r.data.imagens.length === 0) return { ok: false, erro: "Adicione ao menos uma foto antes de publicar." };
  return { ok: true, dados: { ...r.data, botao: r.data.botao || null, imagens: e.imagens.map((u) => u.trim()) } };
}

/** O que quem vende escreve sobre o próprio produto. O contato já chega como endereço completo. */
const EntradaMeu = Entrada.pick({ nome: true, categoria: true, descricao: true, link: true, imagens: true, publicado: true }).extend({ preco_centavos: z.number().int().min(1, "Confira o preço.").max(100_000_000, "Confira o preço.").nullable() });
export type EntradaMeuProduto = z.input<typeof EntradaMeu>;
export function validarMeuProduto(e: EntradaMeuProduto, prefixo: string): { ok: true; dados: z.output<typeof EntradaMeu> } | { ok: false; erro: string } {
  // Só as fotos que a própria pessoa enviou.
  if (!e.imagens.every((u) => u.startsWith(prefixo) && !/\s/.test(u))) return { ok: false, erro: "Envie as fotos do seu aparelho." };
  const r = EntradaMeu.safeParse({ ...e, imagens: e.imagens.map((u) => u.replace(/^http:/, "https:")) });
  if (!r.success) return { ok: false, erro: r.error.issues[0]?.message ?? "Confira os campos." };
  if (r.data.publicado && !r.data.imagens.length) return { ok: false, erro: "Ponha ao menos uma foto antes de publicar." };
  return { ok: true, dados: { ...r.data, imagens: e.imagens } };
}
