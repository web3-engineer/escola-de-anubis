import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Logo } from "@/components/marca/Logo";
import { registrarClique } from "@/lib/afiliados/cliques";
import { carregarLinkPublico } from "@/lib/afiliados/publico";
import { portaAberta } from "@/lib/rito/porta";
import { ehRecorte } from "@/lib/loja/recorte";

const SEM_INDICE = { index: false, follow: false } as const;

export async function generateMetadata({ params }: PageProps<"/a/[codigo]/[ref]">): Promise<Metadata> {
  const { codigo, ref } = await params;
  const link = await carregarLinkPublico(codigo, ref);
  if (!link?.produto) return { title: { absolute: "Escola de Anúbis" }, robots: SEM_INDICE };
  const { nome, descricao, imagem } = link.produto;
  const titulo = `${nome} · Escola de Anúbis`;
  const resumo = descricao.trim() || "Recomendado por um membro da Escola de Anúbis.";
  return {
    title: { absolute: titulo },
    description: resumo,
    robots: SEM_INDICE,
    openGraph: { title: titulo, description: resumo, siteName: "Escola de Anúbis", type: "website", images: imagem ? [{ url: imagem }] : undefined },
    twitter: { card: "summary_large_image", title: titulo, description: resumo, images: imagem ? [imagem] : undefined },
  };
}

export default async function LinkDoAfiliado({ params }: PageProps<"/a/[codigo]/[ref]">) {
  const { codigo, ref } = await params;
  const link = await carregarLinkPublico(codigo, ref);
  if (!link) notFound();
  if (link.produto) {
    // Os cabeçalhos são lidos agora: dentro do after de um componente de servidor não dá para ler o pedido.
    const h = new Headers(await headers());
    after(() => registrarClique(link.linkId, h));
  }
  const p = link.produto;
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center px-5 pt-[calc(2.5rem+env(safe-area-inset-top))] pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-center">
      <Logo pequena prioridade className="h-16 w-auto" />
      <p className="mt-3 font-titulo text-[0.75rem] tracking-[0.3em] text-pergaminho uppercase">Escola de Anúbis</p>
      {p ? (
        <article className="vidro mt-8 w-full overflow-hidden text-left">
          {p.imagem && (
            <div className="loja-imagem aspect-square w-full overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- fotos da Shopee, fora do otimizador de imagens */}
              <img src={p.imagem} alt={p.nome} className={`h-full w-full ${ehRecorte(p.imagem) ? "object-contain p-6" : "object-cover"}`} />
            </div>
          )}
          <div className="space-y-4 p-5">
            <h1 className="font-leitura text-[1.5rem] leading-snug">{p.nome}</h1>
            {p.descricao && <p className="font-leitura text-[1.1rem] leading-relaxed whitespace-pre-line text-pergaminho/90">{p.descricao}</p>}
            <a
              href={link.destino!}
              rel="nofollow sponsored noopener"
              className="flex w-full items-center justify-center border border-ouro/70 bg-sangue/35 px-6 py-3.5 font-titulo text-[0.95rem] tracking-[0.12em] text-ouro transition-colors hover:bg-sangue/60"
            >
              {p.botao}
            </a>
            <p className="text-center font-leitura text-[1rem] text-pergaminho/80 italic">Recomendado por um membro da Escola de Anúbis.</p>
          </div>
        </article>
      ) : (
        <div className="vidro mt-8 w-full px-5 py-8">
          <h1 className="font-leitura text-[1.4rem]">Este produto não está mais disponível</h1>
          <p className="mt-2 font-leitura text-[1.05rem] text-pergaminho/80">O link que você recebeu levava a um produto que saiu das Recomendações da Escola.</p>
        </div>
      )}
      {!portaAberta() && <p className="mt-8 text-[0.85rem] text-cinza">Escola fechada, por convite.</p>}
      <p className="mt-2 max-w-xs pt-2 text-[0.78rem] leading-relaxed text-cinza/80">A compra é feita na Shopee. Preços, disponibilidade e entrega são informados no anúncio.</p>
    </main>
  );
}
