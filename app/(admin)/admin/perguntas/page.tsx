import { EditorPerguntas } from "@/components/admin/EditorPerguntas";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { lerPerguntas } from "@/lib/desperto/perguntas.servidor";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Perguntas do rito · Admin" };

export default async function PerguntasDoRito() {
  await exigirAdmin();
  return (
    <div>
      <h1 className="mb-6 font-titulo text-3xl text-ouro">Perguntas do rito</h1>
      <NavAdmin atual="/admin/perguntas" />
      <EditorPerguntas iniciais={await lerPerguntas()} />
    </div>
  );
}
