"use client";

import { useMemo, useRef, useState } from "react";
import type { Produto } from "@/lib/loja/produtos";

function FotoProduto({ produto, grande = false }: { produto: Produto; grande?: boolean }) {
  const [falhou, setFalhou] = useState(false);
  if (!produto.imagem || falhou) return <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 text-cinza"><span aria-hidden className="text-4xl text-ouro/50">✧</span><span className="text-sm">Foto indisponível</span></div>;
  return (
    // A imagem corresponde ao anúncio; se deixar de carregar, a vitrine informa a ausência.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={produto.imagem} alt={produto.nome} loading={grande ? "eager" : "lazy"} onError={() => setFalhou(true)} className={grande ? "h-full w-full object-contain" : "h-full w-full object-cover"} />
  );
}

export function Vitrine({ produtos }: { produtos: Produto[] }) {
  const [categoria, setCategoria] = useState("Todos");
  const [busca, setBusca] = useState("");
  const [selecionado, setSelecionado] = useState<Produto | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const categorias = ["Todos", ...new Set(produtos.map((p) => p.categoria))];
  const filtrados = useMemo(() => {
    const normalizar = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
    const termo = normalizar(busca.trim());
    return produtos.filter((p) => (categoria === "Todos" || p.categoria === categoria) && normalizar(`${p.nome} ${p.descricao} ${p.categoria}`).includes(termo));
  }, [produtos, busca, categoria]);
  return (
    <div>
      <div className="loja-filtros flex flex-wrap items-center gap-2">
        {categorias.map((c) => <button key={c} type="button" aria-pressed={categoria === c} onClick={() => setCategoria(c)} className="loja-filtro">{c}</button>)}
        <label className="loja-busca ml-auto flex min-w-[13rem] flex-1 items-center gap-2 px-4 py-2 md:max-w-64">
          <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 4 4"/></svg>
          <span className="sr-only">Buscar produtos</span><input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar na vitrine" className="w-full bg-transparent text-sm text-pergaminho outline-none placeholder:text-cinza" />
        </label>
      </div>
      <p className="mt-7 text-sm text-cinza" aria-live="polite">{filtrados.length} {filtrados.length === 1 ? "item encontrado" : "itens encontrados"}</p>
      {filtrados.length ? <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtrados.map((p) => <li key={p.id} className="loja-card vidro overflow-hidden">
          <div className="loja-imagem relative aspect-square overflow-hidden">
            <button type="button" onClick={() => { setSelecionado(p); dialogo.current?.showModal(); }} aria-label={`Ver detalhes de ${p.nome}`} className="block h-full w-full text-left">
              <FotoProduto produto={p} />
            </button>
            <span className="loja-etiqueta pointer-events-none absolute top-3 left-3">{p.categoria}</span>
          </div>
          <div className="flex min-h-48 flex-col p-5">
            <h2 className="font-titulo text-lg leading-snug text-ouro">{p.nome}</h2>
            <p className="mt-2 flex-1 font-leitura text-lg leading-snug text-pergaminho/90">{p.descricao}</p>
            <a href={p.afiliado} target="_blank" rel="noopener noreferrer sponsored" className="loja-acao mt-5 inline-flex items-center justify-between gap-2 py-3 font-titulo text-sm text-ouro"><span>Ver na Shopee</span><span aria-hidden>↗</span></a>
          </div>
        </li>)}
      </ul> : <p className="vidro mt-4 p-6 font-leitura text-lg text-cinza">Nenhum produto encontrado. Experimente outra busca.</p>}
      <dialog ref={dialogo} onClose={() => setSelecionado(null)} aria-labelledby="loja-detalhe-titulo" className="loja-dialogo vidro w-[min(92vw,48rem)] max-w-none p-0 text-pergaminho">
        {selecionado && <div className="relative grid md:grid-cols-2">
          <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar detalhes" className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-bronze/40 bg-noite/90 text-ouro">×</button>
          <div className="loja-imagem aspect-square overflow-hidden"><FotoProduto key={selecionado.id} produto={selecionado} grande /></div>
          <div className="flex flex-col justify-center p-7">
            <p className="text-sm text-bronze">{selecionado.categoria}</p>
            <h2 id="loja-detalhe-titulo" className="mt-2 font-titulo text-2xl leading-snug text-ouro">{selecionado.nome}</h2>
            <p className="mt-3 font-leitura text-xl text-pergaminho/90">{selecionado.descricao}</p>
            <p className="mt-4 text-sm text-cinza">Confira preço, variações e entrega no anúncio da Shopee.</p>
            <a href={selecionado.afiliado} target="_blank" rel="noopener noreferrer sponsored" className="loja-acao mt-5 py-3 font-titulo text-sm text-ouro">Ver na Shopee ↗</a>
          </div>
        </div>}
      </dialog>
    </div>
  );
}
