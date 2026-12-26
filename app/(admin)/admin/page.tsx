import Link from "next/link";
import { modulos } from "@/lib/estudos/consultas";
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
  const [membros, posts, abertas, pendentes, msgs, estudos, venda, turma] = await Promise.all([
    s.supabase.from("profiles").select("id", { count: "exact", head: true }).eq("rito_etapa", "completo").eq("nefertite", false),
    s.supabase.from("posts").select("id", { count: "exact", head: true }),
    s.supabase.from("reports").select("id", { count: "exact", head: true }).eq("status", "aberta"),
    s.supabase.from("alquimia_applications").select("user_id", { count: "exact", head: true }).eq("status", "pendente"),
    s.supabase.rpc("uso_oraculo", { desde }),
    modulos(s.supabase, true),
    s.supabase.from("vendedores").select("user_id", { count: "exact", head: true }).eq("estado", "conversa"),
    s.supabase.from("salas_aula_membros").select("sala_id").eq("user_id", s.user.id).eq("papel", "professor").limit(1),
  ]);
  // Totais de todos os membros (função do banco, só para admin; não expõe o texto das conversas).
  const porDia = new Map<string, { perguntas: number; usd: number }>(
    ((msgs.data ?? []) as { dia: string; perguntas: number; tokens_entrada: number; tokens_saida: number }[]).map((d) => [
      d.dia,
      { perguntas: d.perguntas, usd: custo(Number(d.tokens_entrada), Number(d.tokens_saida)) },
    ]),
  );
  const numeros: [string, number | null][] = [
    ["Membros", membros.count],
    ["Relatos e cadernos", posts.count],
    ["Denúncias abertas", abertas.count],
    ["Candidaturas pendentes", pendentes.count],
    ["Pedidos para vender", venda.count],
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
      <div className="mb-9 grid gap-4 sm:grid-cols-2">
        {!!turma.data?.length && <Painel><h2 className="font-titulo text-xl text-ouro">Minha turma</h2><p className="mt-2 font-leitura text-lg text-pergaminho/90">Veja os alunos, adicione participantes e publique para a turma.</p><Link href="/escola" className="mt-4 inline-block text-ouro hover:underline">Gerenciar minha turma</Link></Painel>}
        <Painel><h2 className="font-titulo text-xl text-ouro">Cursos e conteúdos</h2><p className="mt-2 font-leitura text-lg text-pergaminho/90">{estudos.filter((e) => e.publicado).length} publicado(s) · {estudos.filter((e) => !e.publicado).length} rascunho(s)</p><ul className="mt-2 space-y-1 text-sm text-cinza">{estudos.slice(0, 3).map((e) => <li key={e.id}>{e.titulo} · {e.publicado ? "publicado" : "rascunho"}</li>)}</ul><Link href="/admin/estudos" className="mt-4 inline-block text-ouro hover:underline">Gerenciar conteúdos</Link></Painel>
        <Painel><h2 className="font-titulo text-xl text-ouro">Livros da Biblioteca</h2><p className="mt-2 font-leitura text-lg text-pergaminho/90">Ponha um livro na Biblioteca para todos os membros lerem e ouvirem.</p><Link href="/admin/livros" className="mt-4 inline-block text-ouro hover:underline">Pôr um livro</Link></Painel>
        <Painel><h2 className="font-titulo text-xl text-ouro">Comunicados</h2><p className="mt-2 font-leitura text-lg text-pergaminho/90">Envie uma mensagem para a caixa de avisos dos membros da Escola.</p><Link href="/admin/comunicados" className="mt-4 inline-block text-ouro hover:underline">Escrever comunicado</Link></Painel>
      </div>
      <h2 className="mb-3 font-titulo text-[1.1rem] text-ouro">Oráculo, últimos 7 dias</h2>
      <table className="w-full text-left text-pergaminho/95">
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
