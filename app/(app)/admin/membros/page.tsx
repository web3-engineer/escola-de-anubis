import { BotaoNovaSenha } from "@/components/admin/BotaoNovaSenha";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Membros · Admin" };

type Membro = { id: string; codinome: string | null; nome_exibicao: string; rito_etapa: string; papel: string; suspenso: boolean; criado_em: string };

export default async function Membros() {
  const s = await exigirAdmin();
  const { data } = await s.supabase
    .from("profiles")
    .select("id, codinome, nome_exibicao, rito_etapa, papel, suspenso, criado_em")
    .order("criado_em", { ascending: false })
    .limit(300);
  const membros = (data ?? []) as Membro[];
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Membros</h1>
      <NavAdmin atual="/admin/membros" />
      <p className="mb-6 font-leitura text-lg text-pergaminho/85">
        Não há recuperação por e-mail. Quem esquecer a senha pede a você: gere uma nova aqui e passe para a pessoa, que troca em “Minha conta”.
      </p>
      <ul className="divide-y divide-bronze/20 border-y border-bronze/20">
        {membros.map((m) => (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
            <code className="font-titulo tracking-[0.06em] text-ouro">{m.codinome ?? "—"}</code>
            <span className="text-pergaminho/85">{m.nome_exibicao}</span>
            <span className="text-sm text-cinza">
              {m.papel === "admin" ? "admin · " : ""}
              {m.suspenso ? "suspenso · " : ""}
              {m.rito_etapa === "completo" ? `desde ${m.criado_em.slice(0, 10)}` : `no rito (${m.rito_etapa})`}
            </span>
            {m.codinome && (
              <span className="ml-auto">
                <BotaoNovaSenha userId={m.id} codinome={m.codinome} />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
