import Link from "next/link";
import { Categorias } from "@/components/loja/Categorias";
import { PixEscola } from "@/components/loja/PixEscola";
import { Vitrine } from "@/components/loja/Vitrine";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { categoriasDaVitrine, chaveCategoria } from "@/lib/loja/categorias";
import { pixDaEscola, produtosPublicados } from "@/lib/loja/consultas";
import { exigirMembro } from "@/lib/sessao";
import { meuCadastro } from "@/lib/vender/consultas";

export const metadata = { title: "Recomendações" };

const TITULO = "font-titulo text-[1.35rem] text-ouro";

export default async function Recomendacoes({ searchParams }: { searchParams: Promise<{ produto?: string; categoria?: string }> }) {
  const s = await exigirMembro();
  const [sp, { escola, tribo }, pix, cadastro] = await Promise.all([searchParams, produtosPublicados(s.supabase), pixDaEscola(s.supabase), meuCadastro(s.supabase, s.user.id)]);
  const categorias = categoriasDaVitrine(escola);
  // Categoria que não existe (link antigo, digitada à mão): mostra a vitrine inteira.
  const pedida = typeof sp.categoria === "string" ? categorias.find((c) => c.chave === chaveCategoria(sp.categoria!)) : undefined;
  const produto = typeof sp.produto === "string" ? sp.produto : undefined;
  const vende = cadastro?.estado === "aceito";

  return (
    <div className="tela-larga space-y-10">
      <TopoPagina
        titulo="Recomendações"
        subtitulo="O que a tribo faz e o que a Escola indica."
        imagem={{ src: "/arte/paginas/loja.webp", alt: "Anúbis junto a livros antigos, um cálice com o ankh e um incensário aceso", largura: 740, altura: 330 }}
      />
      {pix && <PixEscola pix={pix} />}

      <section aria-labelledby="da-tribo" className="space-y-5">
        <div>
          <h2 id="da-tribo" className={TITULO}>Da tribo</h2>
          <p className="mt-1.5 max-w-[60ch] font-leitura text-[1.15rem] leading-snug text-pergaminho/95">Feito e vendido por membros que passaram pela curadoria da Escola. Você compra direto de quem vende, e a Escola não ganha porcentagem.</p>
        </div>
        {tribo.length > 0 && <Vitrine key={produto ?? "tribo"} produtos={tribo} produtoInicial={produto} />}
        <div className="vidro flex flex-col gap-4 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="font-leitura text-[1.15rem] leading-snug text-pergaminho/95">{vende ? "Os seus produtos aparecem aqui." : cadastro ? "O seu pedido para vender está com a curadoria." : "Quer vender aqui? Pode ser você ou a sua empresa. Antes, você conversa com a curadoria."}</p>
          <Link href={cadastro && !vende ? "/recomendacoes/vender/conversa" : "/recomendacoes/vender"} className="flex h-11 shrink-0 items-center justify-center rounded-lg border border-ouro/60 px-5 font-titulo text-[0.95rem] text-ouro hover:bg-ouro/10">{vende ? "Meus produtos" : cadastro ? "Ver a conversa" : "Quero vender"}</Link>
        </div>
      </section>

      {escola.length > 0 && (
        <section aria-labelledby="da-escola" className="space-y-5">
          <div>
            <h2 id="da-escola" className={TITULO}>Indicações da Escola</h2>
            <p className="mt-1.5 max-w-[60ch] font-leitura text-[1.15rem] leading-snug text-pergaminho/95">Produtos de lojas parceiras, como a Shopee. A Escola pode receber uma comissão da loja pelas compras feitas por estes links.</p>
          </div>
          {categorias.length > 0 && <Categorias categorias={categorias} ativa={pedida?.chave} />}
          <div id="vitrine" className="scroll-mt-28 md:scroll-mt-20">
            {pedida && (
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h3 className="font-titulo text-[1.1rem] text-ouro">{pedida.nome}</h3>
                <Link href="/recomendacoes#vitrine" className="py-1 text-pergaminho/90 underline-offset-4 hover:text-ouro hover:underline">Ver todas</Link>
              </div>
            )}
            <Vitrine key={`${produto ?? "vitrine"}-${pedida?.chave ?? ""}`} produtos={escola} produtoInicial={produto} categoria={pedida?.nome} />
          </div>
        </section>
      )}
      <p className="border-t border-bronze/20 pt-5 text-sm leading-relaxed text-cinza">Preço, entrega, troca e garantia são responsabilidade de quem vende. Se algo não estiver certo com um produto da tribo, abra o perfil de quem vende e toque em Denunciar.</p>
    </div>
  );
}
