import Link from "next/link";
import { Categorias } from "@/components/loja/Categorias";
import { Vitrine } from "@/components/loja/Vitrine";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { categoriasDaVitrine, chaveCategoria } from "@/lib/loja/categorias";
import { produtosPublicados } from "@/lib/loja/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Loja" };

export default async function Loja({ searchParams }: { searchParams: Promise<{ produto?: string; categoria?: string }> }) {
  const s = await exigirMembro();
  const [sp, produtos] = await Promise.all([searchParams, produtosPublicados(s.supabase)]);
  const categorias = categoriasDaVitrine(produtos);
  // Categoria que não existe (link antigo, digitada à mão): mostra a vitrine inteira.
  const pedida = typeof sp.categoria === "string" ? categorias.find((c) => c.chave === chaveCategoria(sp.categoria!)) : undefined;
  const produto = typeof sp.produto === "string" ? sp.produto : undefined;

  return (
    <div className="space-y-9">
      <TopoPagina
        titulo="Loja da Escola"
        subtitulo="Objetos, livros e instrumentos para a sua prática."
        imagem={{ src: "/arte/paginas/loja.webp", alt: "Anúbis junto a livros antigos, um cálice com o ankh e um incensário aceso", largura: 740, altura: 330 }}
      />

      {produtos.length === 0 ? (
        <p className="text-center font-leitura text-lg text-cinza italic">A vitrine está vazia no momento.</p>
      ) : (
        <>
          {categorias.length > 0 && <Categorias categorias={categorias} ativa={pedida?.chave} />}
          <section id="vitrine" aria-label={pedida ? `Produtos: ${pedida.nome}` : "Todos os produtos"} className="scroll-mt-28 md:scroll-mt-20">
            {pedida && (
              <div className="mb-4 flex items-baseline justify-between gap-4">
                <h2 className="font-titulo text-[1.1rem] tracking-[0.12em] text-ouro uppercase">{pedida.nome}</h2>
                <Link href="/loja#vitrine" className="font-titulo text-sm tracking-[0.1em] text-pergaminho/90 underline-offset-4 hover:text-ouro hover:underline">
                  Todas
                </Link>
              </div>
            )}
            <Vitrine key={`${produto ?? "vitrine"}-${pedida?.chave ?? ""}`} produtos={produtos} produtoInicial={produto} categoria={pedida?.nome} />
          </section>
        </>
      )}
      <p className="border-t border-bronze/20 pt-5 text-sm leading-relaxed text-cinza">Os links levam a lojas parceiras, como a Shopee. Preços, disponibilidade e entrega são informados no anúncio de cada loja. A Escola pode receber uma comissão pelas compras feitas através destes links.</p>
    </div>
  );
}
