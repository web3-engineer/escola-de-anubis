import { EditorEstudo } from "@/components/admin/EditorEstudo";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { acervo, modulos } from "@/lib/estudos/consultas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin · Estudos" };

export default async function AdminEstudos() {
  const s = await exigirAdmin();
  const [lista, livros] = await Promise.all([modulos(s.supabase, true), acervo(s.supabase)]);
  return (
    <div className="space-y-6">
      <h1 className="font-titulo text-3xl text-ouro">Estudos</h1>
      <NavAdmin atual="/admin/estudos" />
      <p className="font-leitura text-lg text-pergaminho/90">Monte aqui o caminho dos alunos. O estudo publicado aparece no Templo e no Caminho de cada um, e a notificação chega no sino e no aparelho de quem a ligou.</p>
      <section className="vidro p-5">
        <h2 className="mb-5 font-titulo text-xl text-ouro">Novo estudo</h2>
        <EditorEstudo acervo={livros} />
      </section>
      {lista.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-titulo text-xl text-ouro">Estudos da Escola</h2>
          {lista.map((m) => (
            <details className="vidro p-5" key={m.id}>
              <summary className="cursor-pointer font-titulo text-ouro">
                {m.titulo} <span className="ml-1 text-xs text-cinza">{m.publicado ? (m.avisado_em ? `Publicado, ${m.avisados} avisados` : "Publicado, sem aviso") : "Rascunho"}</span>
              </summary>
              <div className="mt-5"><EditorEstudo key={`${m.id}-${m.avisado_em}`} estudo={m} acervo={livros} /></div>
            </details>
          ))}
        </section>
      )}
    </div>
  );
}
