import Link from "next/link";
import { redirect } from "next/navigation";
import { FormDadosAfiliado } from "@/components/afiliados/FormDadosAfiliado";
import { SairDoPrograma } from "@/components/afiliados/SairDoPrograma";
import { Painel } from "@/components/ui/Painel";
import { lerMeuAfiliado } from "@/lib/afiliados/estado";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Afiliado · Perfil" };

export default async function PerfilAfiliado() {
  const s = await exigirMembro();
  const afiliado = await lerMeuAfiliado(s.supabase);
  if (!afiliado) redirect("/perfil");
  return (
    <div className="space-y-6">
      <Link href="/perfil" className="text-sm text-cinza hover:text-pergaminho">← Perfil e privacidade</Link>
      <header>
        <h1 className="text-[1.6rem] font-semibold text-pergaminho">Dados de afiliado</h1>
        <p className="mt-1 text-[1rem] text-pergaminho/80">Nome completo, CPF e chave Pix usados nos pagamentos das comissões.</p>
      </header>
      <FormDadosAfiliado
        inicial={{ nome: afiliado.nomeCompleto ?? "", cpf: afiliado.cpf ?? "", pixTipo: afiliado.pixTipo ?? "cpf", pixChave: afiliado.pixChave ?? "" }}
      />
      <Painel>
        <h2 className="mb-2 font-titulo text-[1.1rem] text-ouro">Participação</h2>
        {afiliado.ativo ? (
          <SairDoPrograma />
        ) : (
          <p className="font-leitura text-[1.05rem] text-pergaminho/90">
            Você não participa do programa no momento. Vendas feitas antes da saída continuam sendo acompanhadas em{" "}
            <Link href="/afiliados/resultados" className="text-ouro underline underline-offset-4">Meus resultados</Link>.
          </p>
        )}
      </Painel>
    </div>
  );
}
