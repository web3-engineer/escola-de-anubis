import { notFound, redirect } from "next/navigation";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { FormMeuProduto } from "@/components/vender/FormMeuProduto";
import { CATEGORIAS_CONHECIDAS } from "@/lib/loja/categorias";
import { meusProdutos } from "@/lib/loja/consultas";
import { exigirMembro } from "@/lib/sessao";
import { meuCadastro } from "@/lib/vender/consultas";

export const metadata = { title: "Meu produto" };

export default async function MeuProduto({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const s = await exigirMembro();
  const [{ id }, cadastro, produtos] = await Promise.all([searchParams, meuCadastro(s.supabase, s.user.id), meusProdutos(s.supabase, s.user.id)]);
  if (cadastro?.estado !== "aceito") redirect("/recomendacoes/vender");
  const produto = id ? produtos.find((p) => p.id === id) : undefined;
  if (id && !produto) notFound();
  return (
    <div className="space-y-8">
      <TopoPagina titulo={produto ? "Editar produto" : "Novo produto"} subtitulo="Aparece para toda a tribo, em Recomendações." />
      {produto?.barrado && <p role="status" className="border-l-2 border-brasa pl-3 text-[#e9a297]">A curadoria tirou este produto do ar. Fale com ela pela conversa.</p>}
      <FormMeuProduto eu={s.user.id} produto={produto} categorias={CATEGORIAS_CONHECIDAS.map((c) => c.nome)} />
    </div>
  );
}
