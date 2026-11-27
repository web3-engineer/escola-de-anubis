import { NavAdmin } from "@/components/admin/NavAdmin";
import { Painel } from "@/components/ui/Painel";
import { decidirCandidatura } from "@/lib/admin/acoes";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Candidaturas · Admin" };

type Cand = { user_id: string; motivacao: string; trilhas: string[]; status: string; criado_em: string };

export default async function Candidaturas() {
  const s = await exigirAdmin();
  const { data } = await s.supabase.from("alquimia_applications").select("user_id, motivacao, trilhas, status, criado_em").order("criado_em", { ascending: false });
  const lista = (data ?? []) as Cand[];
  const { data: autores } = lista.length ? await s.supabase.from("profiles").select("id, nome_exibicao").in("id", lista.map((c) => c.user_id)) : { data: [] };
  const nome = new Map(((autores ?? []) as { id: string; nome_exibicao: string }[]).map((a) => [a.id, a.nome_exibicao]));
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Candidaturas da Alquimia</h1>
      <NavAdmin atual="/admin/candidaturas" />
      {lista.length === 0 && <p className="text-cinza italic">Nenhuma candidatura.</p>}
      <ul className="space-y-4">
        {lista.map((c) => (
          <li key={c.user_id}>
            <Painel>
              <p className="font-titulo text-ouro">{nome.get(c.user_id) ?? c.user_id} <span className="text-sm text-cinza">· sala {c.trilhas.map((t) => t.toUpperCase()).join(" e ")} · {c.status}</span></p>
              <p className="mt-2 font-leitura text-lg whitespace-pre-line text-pergaminho/95">{c.motivacao}</p>
              {c.status === "pendente" && (
                <div className="mt-4 flex gap-4">
                  <form action={decidirCandidatura.bind(null, c.user_id, true)}><button type="submit" className="border border-ouro/60 px-4 py-1.5 font-titulo text-sm text-ouro hover:bg-sangue/40">Aprovar</button></form>
                  <form action={decidirCandidatura.bind(null, c.user_id, false)}><button type="submit" className="px-4 py-1.5 text-sm text-cinza hover:text-brasa">Recusar</button></form>
                </div>
              )}
            </Painel>
          </li>
        ))}
      </ul>
    </div>
  );
}
