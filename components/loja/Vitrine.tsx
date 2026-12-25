"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { Palco, PalcoParado } from "@/components/loja/Palco";
import { formatarReais } from "@/lib/afiliados/formato";
import { chaveCategoria } from "@/lib/loja/categorias";
import type { Produto } from "@/lib/loja/produto";
import { ehRecorte } from "@/lib/loja/recorte";
import { formatarCnpj } from "@/lib/vender/cnpj";

function FotoProduto({ produto, grande = false, aoFalhar }: { produto: Produto; grande?: boolean; aoFalhar?: () => void }) {
  const [falhou, setFalhou] = useState(false);
  if (!produto.imagem || falhou) return <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 text-cinza"><span aria-hidden className="text-4xl text-ouro/50">✧</span><span className="text-sm">Foto indisponível</span></div>;
  if (ehRecorte(produto.imagem)) {
    if (grande) return <Palco src={produto.imagem} nome={produto.nome} />;
    return <PalcoParado src={produto.imagem} nome={produto.nome} aoFalhar={() => { setFalhou(true); aoFalhar?.(); }} />;
  }
  return (
    // A imagem corresponde ao anúncio; se deixar de carregar, a vitrine informa a ausência.
    // eslint-disable-next-line @next/next/no-img-element
    <img src={produto.imagem} alt={produto.nome} loading={grande ? "eager" : "lazy"} onError={() => { setFalhou(true); aoFalhar?.(); }} className={grande ? "h-full w-full object-contain" : "h-full w-full object-cover"} />
  );
}

/** Quem compra de um membro sabe de quem compra. Nas indicações da Escola, o preço está no anúncio. */
function Venda({ produto: { vendedor: v, preco }, grande = false }: { produto: Produto; grande?: boolean }) {
  if (!v) return null;
  return (
    <div className={grande ? "mt-5" : "mt-3"}>
      <p className={`font-titulo text-pergaminho ${grande ? "text-[1.6rem]" : "text-[1.15rem]"}`}>{preco ? formatarReais(preco) : "Preço a combinar"}</p>
      <p className="mt-0.5 text-sm text-cinza">Vendido por <Link href={`/membro/${v.user_id}`} className="text-ouro underline-offset-4 hover:underline">{v.nome}</Link>{v.cnpj && `, CNPJ ${formatarCnpj(v.cnpj)}`}</p>
    </div>
  );
}

/** `categoria`: quando vem de um cartão de categoria, mostra só os produtos dela (comparando sem caixa, acento ou plural). */
export function Vitrine({ produtos, produtoInicial, categoria }: { produtos: Produto[]; produtoInicial?: string; categoria?: string }) {
  const chave = categoria ? chaveCategoria(categoria) : "";
  const visiveis = chave ? produtos.filter((p) => chaveCategoria(p.categoria) === chave) : produtos;
  const [selecionado, setSelecionado] = useState<Produto | null>(() => produtos.find((p) => p.id === produtoInicial) ?? null);
  const [fotoAtual, setFotoAtual] = useState(0);
  const [imagensIndisponiveis, setImagensIndisponiveis] = useState<Set<string>>(() => new Set());
  const titulo = useId();
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (produtoInicial && produtos.some((p) => p.id === produtoInicial) && dialogo.current && !dialogo.current.open) dialogo.current.showModal();
  }, [produtoInicial, produtos]);
  const fotos = selecionado?.galeria ?? [];
  const altar = fotos.some(ehRecorte);
  // Com um produto recortado na lista, todos os cartões dela ficam mais altos, para as linhas baterem.
  const alto = visiveis.some((p) => ehRecorte(p.imagem));
  return (
    <div>
      <ul className={`grid gap-4 sm:grid-cols-2 ${alto && visiveis[0]?.vendedor ? "" : "lg:grid-cols-3"}`}>
        {visiveis.filter((p) => !imagensIndisponiveis.has(p.id)).map((p) => <li key={p.id} className="loja-card vidro overflow-hidden">
          <div className={`loja-imagem relative overflow-hidden ${alto ? "aspect-4/5" : "aspect-square"}`}>
            <button type="button" onClick={() => { setSelecionado(p); setFotoAtual(0); dialogo.current?.showModal(); }} aria-label={`Ver detalhes de ${p.nome}`} className="block h-full w-full text-left">
              <FotoProduto produto={p} aoFalhar={() => setImagensIndisponiveis((anteriores) => new Set(anteriores).add(p.id))} />
            </button>
            <span className="loja-etiqueta pointer-events-none absolute top-3 left-3">{p.categoria}</span>
          </div>
          <div className="flex min-h-48 flex-col p-5">
            <h3 className="font-titulo text-lg leading-snug text-ouro">{p.nome}</h3>
            <p className="mt-2 flex-1 font-leitura text-lg leading-snug whitespace-pre-line text-pergaminho/90">{p.descricao}</p>
            <Venda produto={p} />
            <a href={p.link} target="_blank" rel={p.vendedor ? "noopener noreferrer nofollow" : "noopener noreferrer sponsored"} className="loja-acao mt-5 inline-flex items-center justify-between gap-2 py-3 font-titulo text-sm text-ouro"><span>{p.botao}</span><span aria-hidden>↗</span></a>
          </div>
        </li>)}
      </ul>
      <dialog ref={dialogo} onClose={() => { setSelecionado(null); if (produtoInicial) window.history.replaceState(window.history.state, "", categoria ? `/recomendacoes?categoria=${encodeURIComponent(categoria)}` : "/recomendacoes"); }} aria-labelledby={titulo} className={`loja-dialogo vidro max-w-none p-0 text-pergaminho ${altar ? "loja-dialogo-altar w-[min(96vw,68rem)]" : "w-[min(92vw,48rem)]"}`}>
        {selecionado && <div className={`relative grid ${altar ? "md:grid-cols-[1.3fr_1fr]" : "md:grid-cols-2"}`}>
          <button type="button" onClick={() => dialogo.current?.close()} aria-label="Fechar detalhes" className="absolute top-3 right-3 z-10 flex h-10 w-10 items-center justify-center rounded-full border border-bronze/40 bg-noite/90 text-ouro">×</button>
          <div>
            <div className={altar ? (ehRecorte(fotos[fotoAtual]) ? "" : "loja-imagem h-[52dvh] md:h-[min(86dvh,46rem)]") : "loja-imagem aspect-square overflow-hidden"}><FotoProduto key={`${selecionado.id}-${fotoAtual}`} produto={{ ...selecionado, imagem: fotos[fotoAtual] ?? null }} grande /></div>
            {fotos.length > 1 && <div className="flex gap-2 overflow-x-auto p-3" aria-label="Imagens do produto">{fotos.map((foto, indice) => <button key={foto} type="button" onClick={() => setFotoAtual(indice)} aria-label={`Ver foto ${indice + 1} de ${fotos.length}`} aria-pressed={fotoAtual === indice} className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-bronze/40 aria-pressed:border-ouro">{/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={foto} alt="" loading="lazy" crossOrigin={ehRecorte(foto) ? "anonymous" : undefined} className={`h-full w-full ${ehRecorte(foto) ? "object-contain p-1" : "object-cover"}`} /></button>)}</div>}
          </div>
          <div className="flex flex-col justify-center p-7 md:px-9">
            <p className="text-sm text-bronze">{selecionado.categoria}</p>
            <h2 id={titulo} className={`mt-2 font-titulo leading-snug text-ouro ${altar ? "text-[1.7rem] md:text-[2rem]" : "text-2xl"}`}>{selecionado.nome}</h2>
            <p className="mt-3 font-leitura text-xl whitespace-pre-line text-pergaminho/90">{selecionado.descricao}</p>
            <Venda produto={selecionado} grande={altar} />
            <p className="mt-4 text-sm text-cinza">{selecionado.vendedor ? "Combine pagamento e entrega direto com quem vende." : "Confira preço, variações e entrega no anúncio da loja."}</p>
            <a href={selecionado.link} target="_blank" rel={selecionado.vendedor ? "noopener noreferrer nofollow" : "noopener noreferrer sponsored"} className={altar ? "mt-6 flex h-12 items-center justify-center rounded-lg bg-ouro px-5 font-titulo text-[1rem] text-noite hover:brightness-110" : "loja-acao mt-5 py-3 font-titulo text-sm text-ouro"}>{selecionado.botao}{altar ? "" : " ↗"}</a>
          </div>
        </div>}
      </dialog>
    </div>
  );
}
