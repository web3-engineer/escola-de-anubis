import Link from "next/link";
import { BotoesLink } from "@/components/afiliados/BotoesLink";
import { VoltarAfiliados } from "@/components/afiliados/Voltar";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { exigirPrograma, podeGerarLinks } from "@/lib/afiliados/estado";
import { VERSAO_TERMOS } from "@/lib/afiliados/termos";
import { ehLinkShopee } from "@/lib/afiliados/urlProduto";
import { COLUNAS_PRODUTO, type LinhaProduto } from "@/lib/loja/produto";
import { ehRecorte } from "@/lib/loja/recorte";

export const metadata = { title: "Produtos físicos · Afiliados" };

export default async function ProdutosAfiliados() {
  const { s, estado, afiliado } = await exigirPrograma();
  const pode = podeGerarLinks(estado, afiliado, s.perfil.suspenso);
  const { data } = await s.supabase.from("loja_produtos").select(COLUNAS_PRODUTO).eq("publicado", true).is("vendedor", null).order("ordem").order("criado_em");
  const produtos = ((data ?? []) as LinhaProduto[]).filter((p) => p.imagens.length > 0 && ehLinkShopee(p.link));

  let motivo = null;
  if (!pode) {
    if (estado.aberto && (!afiliado || !afiliado.ativo) && !s.perfil.suspenso && !afiliado?.suspenso) {
      motivo = (
        <>
          Torne-se afiliado para gerar seus links.{" "}
          <Link href="/afiliados/cadastro" className="text-ouro underline underline-offset-4">Fazer o cadastro</Link>
        </>
      );
    } else if (estado.aberto && afiliado?.ativo && !afiliado.suspenso && !s.perfil.suspenso && afiliado.termosVersao < VERSAO_TERMOS) {
      motivo = (
        <>
          Os Termos do Programa mudaram. Leia e aceite para voltar a gerar links.{" "}
          <Link href="/afiliados/termos" className="text-ouro underline underline-offset-4">Ler os Termos</Link>
        </>
      );
    } else {
      motivo = "A geração de links está parada no momento.";
    }
  }

  return (
    <div className="space-y-8">
      <VoltarAfiliados />
      <TopoPagina titulo="Produtos físicos" subtitulo="Escolha um produto e compartilhe o seu link." />
      {motivo && <p role="status" className="border border-bronze/50 px-4 py-3 text-[0.95rem] text-pergaminho/90">{motivo}</p>}
      {produtos.length === 0 ? (
        <p className="text-center font-leitura text-lg text-cinza italic">Não há produtos publicados no momento.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {produtos.map((p) => (
            <li key={p.id} className="vidro flex gap-4 overflow-hidden p-3">
              <div className="loja-imagem h-24 w-24 shrink-0 overflow-hidden rounded-xl">
                {/* eslint-disable-next-line @next/next/no-img-element -- fotos da Shopee, fora do otimizador de imagens */}
                <img src={p.imagens[0]} alt="" loading="lazy" className={`h-full w-full ${ehRecorte(p.imagens[0]) ? "object-contain p-2" : "object-cover"}`} />
              </div>
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-leitura text-[1.05rem] leading-snug text-pergaminho">{p.nome}</p>
                {pode && <BotoesLink produtoId={p.id} nome={p.nome} />}
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="border-t border-bronze/20 pt-5 text-sm leading-relaxed text-cinza">
        O link abre uma página da Escola com o produto e leva à Shopee. Toda compra feita a partir dele conta para você, inclusive de outros produtos.
      </p>
    </div>
  );
}
