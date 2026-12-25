import { redirect } from "next/navigation";
import { TopoPagina } from "@/components/ui/TopoPagina";
import { PedidoVender } from "@/components/vender/PedidoVender";
import { exigirMembro } from "@/lib/sessao";
import { meuCadastro } from "@/lib/vender/consultas";

export const metadata = { title: "Meu cadastro de venda" };

export default async function CadastroVenda() {
  const s = await exigirMembro();
  const cadastro = await meuCadastro(s.supabase, s.user.id);
  if (cadastro?.estado !== "aceito") redirect("/recomendacoes/vender");
  return (
    <div className="space-y-8">
      <TopoPagina titulo="Meu cadastro" subtitulo="A curadoria recebe um aviso do que mudou." />
      <PedidoVender cadastro={cadastro} nomeInicial={cadastro.nome} />
    </div>
  );
}
