"use client";

import { useEffect, useRef, useState } from "react";
import { chaveCategoria } from "@/lib/loja/categorias";
import type { Produto } from "@/lib/loja/produto";

function FotoProduto({ produto, grande = false, aoFalhar }: { produto: Produto; grande?: boolean; aoFalhar?: () => void }) {
  const [falhou, setFalhou] = useState(false);
  if (!produto.imagem || falhou) return <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 text-cinza"><span aria-hidden className="text-4xl text-ouro/50">✧</span><span className="text-sm">Foto indisponível</span></div>;
  return (
    // A imagem corresponde ao anúncio; se deixar de carregar, a vitrine informa a ausência.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={produto.imagem} alt={produto.nome} loading={grande ? "eager" : "lazy"} onError={() => { setFalhou(true); aoFalhar?.(); }} className={grande ? "h-full w-full object-contain" : "h-full w-full object-cover"} />
  );
}

/** `categoria`: quando vem de um cartão da Loja, mostra só os produtos dela (comparando sem caixa, acento ou plural). */
export function Vitrine({ produtos, produtoInicial, categoria }: { produtos: Produto[]; produtoInicial?: string; categoria?: string }) {
  const chave = categoria ? chaveCategoria(categoria) : "";
  const visiveis = chave ? produtos.filter((p) => chaveCategoria(p.categoria) === chave) : produtos;
  const [selecionado, setSelecionado] = useState<Produto | null>(() => produtos.find((p) => p.id === produtoInicial) ?? null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [imagensIndisponiveis, setImagensIndisponiveis] = useState<Set<string>>(() => new Set());
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (produtoInicial && produtos.some((p) => p.id === produtoInicial) && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [produtoInicial, produtos]);
  const fotos = selecionado?.galeria ?? [];
  return (
    <div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visiveis.filter((p) => !imagensIndisponiveis.has(p.id)).map((p) => <li key={p.id} className="loja-card vidro overflow-hidden">
          <div className="loja-imagem relative aspect-square overflow-hidden">
            <button type="button" onClick={() => { setSelecionado(p); setFotoAtual(0); dialogo.current?.showModal(); }} aria-label={`Ver detalhes de ${p.nome}`} className="block h-full w-full text-left">
              <FotoProduto produto={p} aoFalhar={() => setImagensIndisponiveis((anteriores) => new Set(anteriores).add(p.id))} />
            </button>
            <span className="loja-etiqueta pointer-events-none absolute top-3 left-3">{p.categoria}</span>
          </div>
          <div className="flex min-h-48 flex-col p-5">
            <h2 className="font-titulo text-lg leading-snug text-ouro">{p.nome}</h2>
            <p className="mt-2 flex-1 font-leitura text-lg leading-snug text-pergaminho/90">{p.descricao}</p>
            <a href={p.link} target="_blank" rel="noopener noreferrer sponsored" className="loja-acao mt-5 inline-flex items-center justify-between gap-2 py-3 font-titulo text-sm text-ouro"><span>{p.botao}</span><span aria-hidden>↗</span></a>
          </div>
        </li>)}
      </ul>
      <dialog ref={dialogo} onClose={() => { setSelecionado(null); if (produtoInicial) window.history.replaceState(window.history.state, "", categoria ? `/loja?categoria=${encodeURIComponent(categoria)}` : "/loja"); }} aria-labelledby="loja-detalhe-titulo" className="loja-dialogo vidro w-[min(92vw,48rem)] max-w-none p-0 text-pergaminho">
        {selecionado && <div className="relative grid md:grid-cols-2">
          <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar detalhes" className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-bronze/40 bg-noite/90 text-ouro">×</button>
          <div>
            <div className="loja-imagem aspect-square overflow-hidden"><FotoProduto key={`${selecionado.id}-${fotoAtual}`} produto={{ ...selecionado, imagem: fotos[fotoAtual] ?? null }} grande /></div>
            {fotos.length > 1 && <div className="flex gap-2 overflow-x-auto p-3" aria-label="Imagens do produto">{fotos.map((foto, indice) => <button key={foto} type="button" onClick={() => setFotoAtual(indice)} aria-label={`Ver foto ${indice + 1} de ${fotos.length}`} aria-pressed={fotoAtual === indice} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-bronze/40 aria-pressed:border-ouro"><FotoProduto produto={{ ...selecionado, imagem: foto }} /></button>)}</div>}
          </div>
          <div className="flex flex-col justify-center p-7">
            <p className="text-sm text-bronze">{selecionado.categoria}</p>
            <h2 id="loja-detalhe-titulo" className="mt-2 font-titulo text-2xl leading-snug text-ouro">{selecionado.nome}</h2>
            <p className="mt-3 font-leitura text-xl text-pergaminho/90">{selecionado.descricao}</p>
            <p className="mt-4 text-sm text-cinza">Confira preço, variações e entrega no anúncio da loja.</p>
            <a href={selecionado.link} target="_blank" rel="noopener noreferrer sponsored" className="loja-acao mt-5 py-3 font-titulo text-sm text-ouro">{selecionado.botao} ↗</a>
          </div>
        </div>}
      </dialog>
    </div>
  );
}
