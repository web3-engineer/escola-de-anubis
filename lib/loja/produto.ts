import { z } from "zod";

/** Produto como a vitrine e o aviso semanal usam. */
export type Produto = {
  /** Id do anúncio antigo quando existe (mantém os links /loja?produto= já enviados), senão o uuid. */
  id: string;
  nome: string;
  categoria: string;
  descricao: string;
  link: string;
  /** Texto do botão de compra, já resolvido. */
  botao: string;
  imagem: string | null;
  galeria: string[];
};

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
};

export const COLUNAS_PRODUTO = "id, legado_id, nome, categoria, descricao, link, botao, imagens, publicado, ordem";
export const MAX_FOTOS = 10;

export function botaoPadrao(link: string): string {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return host === "shopee.com.br" || host.endsWith(".shopee.com.br") ? "Ver na Shopee" : "Ver na loja";
  } catch {
    return "Ver na loja";
  }
}

export function deLinha(l: LinhaProduto): Produto {
  return {
    id: l.legado_id ?? l.id,
    nome: l.nome,
    categoria: l.categoria,
    descricao: l.descricao,
    link: l.link,
    botao: l.botao ?? botaoPadrao(l.link),
    imagem: l.imagens[0] ?? null,
    galeria: l.imagens,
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
