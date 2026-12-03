"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { apagarProduto, salvarProduto } from "@/lib/loja/acoes";
import { conferirArquivo, extensaoDe } from "@/lib/loja/fotos";
import { MAX_FOTOS, type LinhaProduto } from "@/lib/loja/produto";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const campo = "mt-1 w-full rounded-lg border border-bronze/40 bg-carvao/70 px-3 py-2 text-pergaminho focus:border-ouro";
const botaoPequeno = "rounded border border-bronze/40 px-2 py-1 text-xs text-pergaminho hover:border-ouro disabled:opacity-40";

/** Formulário de um produto da loja (novo quando `produto` não vem). Fotos vão direto para o bucket "loja". */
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
  // Fotos enviadas agora e ainda não salvas: se saírem da lista antes de salvar, são apagadas do armazenamento.
  const [naoSalvas, setNaoSalvas] = useState<Set<string>>(() => new Set());
  const [urlFoto, setUrlFoto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [aviso, setAviso] = useState<string>();
  const [pendente, iniciar] = useTransition();
  const lotado = imagens.length >= MAX_FOTOS;

  async function enviarFotos(arquivos: FileList | null) {
    if (!arquivos?.length) return;
    setErro(undefined);
    const lista = Array.from(arquivos).slice(0, MAX_FOTOS - imagens.length);
    for (const f of lista) {
      const problema = conferirArquivo(f);
      if (problema) return setErro(problema);
    }
    setEnviando(true);
    const sb = criarClienteNavegador();
    const novas: string[] = [];
    for (const f of lista) {
      const caminho = `produtos/${crypto.randomUUID()}.${extensaoDe(f.type)}`;
      const { error } = await sb.storage.from("loja").upload(caminho, f, { contentType: f.type });
      if (error) {
        setErro(`Não foi possível enviar ${f.name}.`);
        break;
      }
      novas.push(sb.storage.from("loja").getPublicUrl(caminho).data.publicUrl);
    }
    setNaoSalvas((atual) => new Set([...atual, ...novas]));
    setImagens((atual) => [...atual, ...novas].slice(0, MAX_FOTOS));
    setEnviando(false);
  }

  function adicionarUrl() {
    const u = urlFoto.trim();
    if (!/^https:\/\/\S+$/.test(u)) return setErro("O endereço da foto precisa começar com https://");
    setErro(undefined);
    setImagens((atual) => (atual.includes(u) ? atual : [...atual, u].slice(0, MAX_FOTOS)));
    setUrlFoto("");
  }

  function tirar(u: string) {
    setImagens((a) => a.filter((x) => x !== u));
    if (!naoSalvas.has(u)) return;
    const caminho = u.split("/storage/v1/object/public/loja/")[1];
    if (caminho) void criarClienteNavegador().storage.from("loja").remove([decodeURIComponent(caminho)]);
    setNaoSalvas((atual) => { const n = new Set(atual); n.delete(u); return n; });
  }

  const mover = (i: number, d: -1 | 1) =>
    setImagens((atual) => {
      const j = i + d;
      if (j < 0 || j >= atual.length) return atual;
      const nova = [...atual];
      [nova[i], nova[j]] = [nova[j]!, nova[i]!];
      return nova;
    });

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    setErro(undefined);
    setAviso(undefined);
    iniciar(async () => {
      const r = await salvarProduto(produto?.id ?? null, { nome, categoria, descricao, link, botao, imagens, publicado, ordem });
      if (!r.ok) return setErro(r.erro);
      setAviso(produto ? "Produto salvo." : "Produto criado.");
      setNaoSalvas(new Set());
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

      <fieldset className="space-y-3">
        <legend className="text-sm text-ouro">Fotos ({imagens.length} de {MAX_FOTOS}) · a primeira é a capa</legend>
        {imagens.length > 0 && (
          <ul className="flex flex-wrap gap-3">
            {imagens.map((u, i) => (
              <li key={u} className="w-28 space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt={`Foto ${i + 1}`} className="aspect-square w-28 rounded-lg border border-bronze/40 object-cover" />
                <div className="flex gap-1">
                  <button type="button" className={botaoPequeno} onClick={() => mover(i, -1)} disabled={i === 0} aria-label={`Mover foto ${i + 1} para antes`}>←</button>
                  <button type="button" className={botaoPequeno} onClick={() => mover(i, 1)} disabled={i === imagens.length - 1} aria-label={`Mover foto ${i + 1} para depois`}>→</button>
                  <button type="button" className={botaoPequeno} onClick={() => tirar(u)} aria-label={`Tirar foto ${i + 1}`}>✕</button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <label className="block text-sm text-pergaminho">Enviar fotos (JPG, WebP ou PNG, até 5 MB)
          <input className="mt-1 block text-sm text-cinza" type="file" accept="image/jpeg,image/webp,image/png" multiple disabled={lotado || enviando} onChange={(e) => { void enviarFotos(e.target.files); e.target.value = ""; }} />
        </label>
        <div className="flex gap-2">
          <input className={campo} type="url" value={urlFoto} onChange={(e) => setUrlFoto(e.target.value)} placeholder="ou cole o endereço de uma foto (https://…)" disabled={lotado} />
          <button type="button" className="mt-1 shrink-0 rounded-lg border border-bronze/40 px-3 text-sm text-pergaminho hover:border-ouro disabled:opacity-40" onClick={adicionarUrl} disabled={lotado || !urlFoto.trim()}>Adicionar</button>
        </div>
        {enviando && <p role="status" className="text-sm text-cinza">Enviando fotos…</p>}
      </fieldset>

      <label className="block text-sm text-ouro">Ordem na vitrine<input className={campo} type="number" value={ordem} onChange={(e) => setOrdem(Number(e.target.value) || 0)} min={-100000} max={100000} /><span className="text-xs text-cinza">Números menores aparecem primeiro.</span></label>
      <label className="flex items-center gap-2 text-sm text-pergaminho"><input type="checkbox" checked={publicado} onChange={(e) => setPublicado(e.target.checked)} /> Publicar na loja</label>

      {erro && <p role="alert" className="text-brasa">{erro}</p>}
      {aviso && <p role="status" className="text-ouro">{aviso}</p>}
      <div className="flex flex-wrap items-center gap-4">
        <button className="rounded-lg border border-ouro/60 px-5 py-2 font-titulo text-ouro hover:bg-ouro/10 disabled:opacity-50" type="submit" disabled={pendente || enviando}>{produto ? "Salvar produto" : "Criar produto"}</button>
        {produto && <button type="button" onClick={apagar} disabled={pendente || enviando} className="text-sm text-brasa underline-offset-4 hover:underline">Apagar produto</button>}
      </div>
    </form>
  );
}
