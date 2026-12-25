"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CampoFotos } from "@/components/loja/CampoFotos";
import { apagarProduto, salvarProduto } from "@/lib/loja/acoes";
import { MAX_FOTOS, type LinhaProduto } from "@/lib/loja/produto";

const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";

/** Formulário de uma indicação da Escola (nova quando `produto` não vem). */
export function FormProduto({ produto, categorias, ordemInicial = 0 }: { produto?: LinhaProduto; categorias: string[]; ordemInicial?: number }) {
  const router = useRouter();
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [categoria, setCategoria] = useState(produto?.categoria ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [link, setLink] = useState(produto?.link ?? "");
  const [botao, setBotao] = useState(produto?.botao ?? "");
  const [imagens, setImagens] = useState<string[]>(produto?.imagens ?? []);
  const [publicado, setPublicado] = useState(produto?.publicado ?? false);
  const [ordem, setOrdem] = useState(produto?.ordem ?? ordemInicial);
  const [urlFoto, setUrlFoto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [pendente, iniciar] = useTransition();
  const lotado = imagens.length >= MAX_FOTOS;

  function adicionarUrl() {
    const u = urlFoto.trim();
    if (!/^https:\/\/\S+$/.test(u)) return setErro("O endereço da foto precisa começar com https://");
    setErro(undefined);
    setImagens((atual) => (atual.includes(u) ? atual : [...atual, u].slice(0, MAX_FOTOS)));
    setUrlFoto("");
  }

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined);
    setAviso(undefined);
    iniciar(async () => {
      const r = await salvarProduto(produto?.id ?? null, { nome, categoria, descricao, link, botao, imagens, publicado, ordem });
      if (!r.ok) return setErro(r.erro);
      setAviso(produto ? "Produto salvo." : "Produto criado.");
      if (!produto) {
        setNome(""); setCategoria(""); setDescricao(""); setLink(""); setBotao(""); setImagens([]); setPublicado(false); setOrdem(ordemInicial - 1);
      }
      router.refresh();
    });
  }

  function apagar() {
    if (!produto || !window.confirm(`Apagar "${produto.nome}"? As fotos enviadas pelo painel também serão apagadas. Não dá para desfazer.`)) return;
    iniciar(async () => {
      const r = await apagarProduto(produto.id);
      if (!r.ok) return setErro(r.erro);
      router.refresh();
    });
  }

  const id = produto?.id ?? "novo";
  return (
    <form onSubmit={salvar} className="space-y-4">
      <label className="block text-sm text-ouro">Nome<input className={campo} value={nome} onChange={(e) => setNome(e.target.value)} required maxLength={120} /></label>
      <label className="block text-sm text-ouro">Categoria
        <input className={campo} value={categoria} onChange={(e) => setCategoria(e.target.value)} required maxLength={60} list={`categorias-${id}`} />
        <datalist id={`categorias-${id}`}>{categorias.map((c) => <option key={c} value={c} />)}</datalist>
      </label>
      <label className="block text-sm text-ouro">Descrição<textarea className={campo} value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={3} maxLength={600} /></label>
      <label className="block text-sm text-ouro">Link do produto<input className={campo} type="url" value={link} onChange={(e) => setLink(e.target.value)} required maxLength={500} placeholder="https://…" /></label>
      <label className="block text-sm text-ouro">Texto do botão<input className={campo} value={botao} onChange={(e) => setBotao(e.target.value)} maxLength={40} placeholder="Em branco: “Ver na Shopee” ou “Ver na loja”, pelo link" /></label>

      <CampoFotos pasta="produtos" imagens={imagens} setImagens={setImagens} salvas={produto?.imagens ?? []} enviando={enviando} setEnviando={setEnviando} />
      <div className="flex gap-2">
          <input className={campo} type="url" value={urlFoto} onChange={(e) => setUrlFoto(e.target.value)} placeholder="ou cole o endereço de uma foto (https://…)" disabled={lotado} />
          <button type="button" className="mt-1 shrink-0 rounded-lg border border-bronze/40 px-3 text-sm text-pergaminho hover:border-ouro disabled:opacity-40" onClick={adicionarUrl} disabled={lotado || !urlFoto.trim()}>Adicionar</button>
        </div>

      <label className="block text-sm text-ouro">Ordem na vitrine<input className={campo} type="number" value={ordem} onChange={(e) => setOrdem(Number(e.target.value) || 0)} min={-100000} max={100000} /><span className="text-xs text-cinza">Números menores aparecem primeiro.</span></label>
      <label className="flex items-center gap-2 text-sm text-pergaminho"><input type="checkbox" checked={publicado} onChange={(e) => setPublicado(e.target.checked)} /> Publicar em Recomendações</label>

      {erro && <p role="alert" className="text-brasa">{erro}</p>}
      {aviso && <p role="status" className="text-ouro">{aviso}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button className="rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50" type="submit" disabled={pendente || enviando}>{produto ? "Salvar produto" : "Criar produto"}</button>
        {produto && <button type="button" onClick={apagar} disabled={pendente || enviando} className="text-sm text-brasa underline-offset-4 hover:underline">Apagar produto</button>}
      </div>
    </form>
  );
}
