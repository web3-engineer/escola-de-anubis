import { EditorPerguntas } from "@/components/admin/EditorPerguntas";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { lerPerguntas } from "@/lib/desperto/perguntas.servidor";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Perguntas do rito · Admin" };

export default async function PerguntasDoRito() {
  await exigirAdmin();
  const perguntas = await lerPerguntas().catch(() => null);
  return (
    <div>
      <h1 className="mb-6 font-titulo text-3xl text-ouro">Perguntas do rito</h1>
      <NavAdmin atual="/admin/perguntas" />
      {perguntas ? <EditorPerguntas iniciais={perguntas} /> : <p role="alert" className="font-leitura text-lg text-pergaminho">Não consegui ler as perguntas publicadas agora. Recarregue a página em instantes.</p>}
    </div>
  );
}
