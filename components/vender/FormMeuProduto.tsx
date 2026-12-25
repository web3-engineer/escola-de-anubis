"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CampoFotos } from "@/components/loja/CampoFotos";
import { Botao } from "@/components/ui/Botao";
import { AreaTexto, Entrada, Erro, Rotulo } from "@/components/ui/Campo";
import { reaisParaCentavos } from "@/lib/afiliados/formato";
import { escritoDe, montarUrl, redeDe } from "@/lib/forum/links";
import { apagarMeuProduto, salvarMeuProduto } from "@/lib/loja/acoes";
import type { LinhaProduto } from "@/lib/loja/produto";
import { chamarServidor } from "@/lib/ritual/chamar";

const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { minimumFractionDigits: 2 });

export function FormMeuProduto({ eu, produto, categorias }: { eu: string; produto?: LinhaProduto; categorias: string[] }) {
  const router = useRouter();
  const [nome, setNome] = useState(produto?.nome ?? "");
  const [categoria, setCategoria] = useState(produto?.categoria ?? "");
  const [descricao, setDescricao] = useState(produto?.descricao ?? "");
  const [preco, setPreco] = useState(produto?.preco_centavos ? reais(produto.preco_centavos) : "");
  const [por, setPor] = useState<"whatsapp" | "link">(produto && redeDe(produto.link) !== "whatsapp" ? "link" : "whatsapp");
  const [contato, setContato] = useState(produto ? escritoDe({ url: produto.link }) : "");
  const [imagens, setImagens] = useState<string[]>(produto?.imagens ?? []);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string>();
  const [salvando, iniciar] = useTransition();

  const salvar = (publicado: boolean) => {
    setErro(undefined);
    const centavos = preco.trim() ? reaisParaCentavos(preco) : null;
    if (preco.trim() && !centavos) return setErro("Escreva o preço assim: 45,00.");
    const u = montarUrl(por, contato);
    if ("erro" in u) return setErro(u.erro);
    iniciar(async () => {
      const r = await chamarServidor(() => salvarMeuProduto(produto?.id ?? null, { nome, categoria, descricao, link: u.url.replace(/^http:/, "https:"), imagens, publicado, preco_centavos: centavos }));
      if (!r.ok || !r.valor.ok) return setErro(r.ok ? (r.valor as { erro: string }).erro : r.erro);
      router.push("/recomendacoes/vender");
      router.refresh();
    });
  };
  const apagar = () => {
    if (!produto || !confirm(`Apagar "${produto.nome}" e as fotos dele? Não dá para desfazer.`)) return;
    iniciar(async () => {
      const r = await chamarServidor(() => apagarMeuProduto(produto.id));
      if (!r.ok || !r.valor.ok) return setErro(r.ok ? r.valor.erro : r.erro);
      router.push("/recomendacoes/vender");
      router.refresh();
    });
  };
  const parado = salvando || enviando;
  return (
    <form onSubmit={(e) => { e.preventDefault(); salvar(true); }} className="space-y-7">
      <CampoFotos pasta={`vendedores/${eu}`} imagens={imagens} setImagens={(v) => { setErro(undefined); setImagens(v); }} salvas={produto?.imagens ?? []} enviando={enviando} setEnviando={setEnviando} />
      <div><Rotulo htmlFor="nome">Nome do produto</Rotulo><Entrada id="nome" required maxLength={120} value={nome} onChange={(e) => setNome(e.target.value)} /></div>
      <div className="grid gap-7 sm:grid-cols-2">
        <div><Rotulo htmlFor="categoria">Categoria</Rotulo><Entrada id="categoria" required maxLength={60} list="categorias" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Velas, cristais, livros…" /><datalist id="categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist></div>
        <div><Rotulo htmlFor="preco">Preço em reais</Rotulo><Entrada id="preco" inputMode="decimal" maxLength={14} value={preco} onChange={(e) => setPreco(e.target.value)} placeholder="45,00 (em branco: a combinar)" /></div>
      </div>
      <div><Rotulo htmlFor="descricao">Descrição</Rotulo><AreaTexto id="descricao" rows={4} maxLength={600} value={descricao} onChange={(e) => setDescricao(e.target.value)} placeholder="O que é, do que é feito, tamanho e prazo." /></div>
      <fieldset>
        <legend className="mb-3 font-leitura text-lg text-pergaminho/95">Por onde a pessoa compra?</legend>
        <div className="mb-3 grid grid-cols-2 gap-3">
          {([["whatsapp", "WhatsApp"], ["link", "Meu site"]] as const).map(([v, n]) => (
            <label key={v} className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-lg border border-bronze/50 px-2 text-center font-titulo text-[0.95rem] text-pergaminho has-checked:border-ouro has-checked:text-ouro has-focus-visible:outline-2 has-focus-visible:outline-ouro">
              <input type="radio" name="por" checked={por === v} onChange={() => { setPor(v); setContato(""); }} className="accent-[var(--color-ouro)]" />{n}
            </label>
          ))}
        </div>
        <label htmlFor="contato" className="sr-only">{por === "whatsapp" ? "Número do WhatsApp com DDD" : "Endereço do site"}</label>
        <Entrada id="contato" required maxLength={400} inputMode={por === "whatsapp" ? "tel" : "url"} value={contato} onChange={(e) => setContato(e.target.value)} placeholder={por === "whatsapp" ? "85 99999-0000" : "www.seusite.com.br"} />
      </fieldset>
      <Erro>{erro}</Erro>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <Botao type="submit" disabled={parado}>{salvando ? "Salvando…" : produto?.publicado ? "Salvar" : "Publicar"}</Botao>
        <Botao type="button" variante="sutil" disabled={parado} onClick={(e) => { if (e.currentTarget.form?.reportValidity()) salvar(false); }}>{produto?.publicado ? "Tirar da vitrine" : "Guardar sem publicar"}</Botao>
        <Link href="/recomendacoes/vender" className="py-2 text-cinza hover:text-pergaminho">Voltar</Link>
        {produto && <button type="button" onClick={apagar} disabled={parado} className="py-2 text-cinza hover:text-brasa sm:ml-auto">Apagar produto</button>}
      </div>
    </form>
  );
}
