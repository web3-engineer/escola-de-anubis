import { redirect } from "next/navigation";
import { FormCadastro } from "@/components/afiliados/FormCadastro";
import { VoltarAfiliados } from "@/components/afiliados/Voltar";
import { exigirPrograma } from "@/lib/afiliados/estado";

export const metadata = { title: "Cadastro de afiliado" };

export default async function Cadastro() {
  const { s, estado, afiliado } = await exigirPrograma();
  if (!estado.aberto || afiliado?.ativo || afiliado?.suspenso || s.perfil.suspenso) redirect("/afiliados");
  const inicial = afiliado
    ? { nome: afiliado.nomeCompleto ?? "", cpf: afiliado.cpf ?? "", pixTipo: afiliado.pixTipo ?? "cpf", pixChave: afiliado.pixChave ?? "" }
    : undefined;
  return (
    <div className="space-y-6">
      <VoltarAfiliados />
      <header>
        <h1 className="text-[1.6rem] font-semibold text-pergaminho">Cadastro de afiliado</h1>
        <p className="mt-1 text-[1rem] text-pergaminho/80">
          {afiliado ? "Confira seus dados para voltar ao programa." : "Informe seus dados para receber as comissões por Pix."}
        </p>
      </header>
      <FormCadastro inicial={inicial} />
    </div>
  );
}
