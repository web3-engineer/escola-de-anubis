import { NavAdmin } from "@/components/admin/NavAdmin";
import { Painel } from "@/components/ui/Painel";
import { pendentesRevisao } from "@/lib/alquimia/fichas";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Admin" };

// Estimativa grosseira: Opus 5.5 a US$ 4/M de entrada e US$ 20/M de saída (cache lido sai mais barato que isso).
const custo = (ent: number, sai: number) => (ent * 4 + sai * 20) / 1e6;
const seteDiasAtras = () => new Date(Date.now() - 7 * 864e5).toISOString();

export default async function Admin() {
  const s = await exigirAdmin();
  const desde = seteDiasAtras();
  const [membros, posts, abertas, pendentes, msgs] = await Promise.all([
    s.supabase.from("profiles").select("id", { count: "exact", head: true }).eq("rito_etapa", "completo"),
    s.supabase.from("posts").select("id", { count: "exact", head: true }),
    s.supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "aberta"),
    s.supabase.from("alquimia_applications").select("user_id", { count: "exact", head: true }).eq("status", "pendente"),
    s.supabase.from("oracle_messages").select("papel, tokens_entrada, tokens_saida, criado_em").gte("criado_em", desde),
  ]);
  const porDia = new Map<string, { perguntas: number; usd: number }>();
  for (const m of (msgs.data ?? []) as { papel: string; tokens_entrada: number | null; tokens_saida: number | null; criado_em: string }[]) {
    const dia = m.criado_em.slice(0, 10);
    const d = porDia.get(dia) ?? { perguntas: 0, usd: 0 };
    if (m.papel === "user") d.perguntas++;
    else d.usd += custo(m.tokens_entrada ?? 0, m.tokens_saida ?? 0);
    porDia.set(dia, d);
  }
  const numeros: [string, number | null][] = [
    ["Membros", membros.count],
    ["Relatos e cadernos", posts.count],
    ["Denúncias abertas", abertas.count],
    ["Candidaturas pendentes", pendentes.count],
    ["Fichas da Sala B a revisar", pendentesRevisao()],
  ];
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[2rem] tracking-[0.04em] text-ouro">Cuidador da Escola</h1>
      <NavAdmin atual="/admin" />
      <ul className="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {numeros.map(([n, v]) => (
          <li key={n}><Painel><p className="font-titulo text-[1.8rem] text-ouro">{v ?? 0}</p><p className="text-sm text-cinza">{n}</p></Painel></li>
        ))}
      </ul>
      <h2 className="mb-3 font-titulo text-[1.1rem] text-ouro">Oráculo, últimos 7 dias</h2>
      <table className="w-full text-left text-pergaminho/90">
        <thead className="text-sm text-cinza"><tr><th className="py-1">Dia</th><th>Perguntas</th><th>Custo estimado (US$)</th></tr></thead>
        <tbody>
          {[...porDia.entries()].sort().reverse().map(([dia, d]) => (
            <tr key={dia} className="border-t border-bronze/20"><td className="py-1.5">{dia}</td><td>{d.perguntas}</td><td>{d.usd.toFixed(2)}</td></tr>
          ))}
          {porDia.size === 0 && <tr><td colSpan={3} className="py-2 text-cinza italic">Nenhuma pergunta ainda.</td></tr>}
        </tbody>
      </table>
      <p className="mt-2 text-xs text-cinza">Estimativa pela tabela de preço do Opus 5.5 (US$ 4 / 20 por milhão de tokens); o valor real está no console da Anthropic.</p>
    </div>
  );
}
