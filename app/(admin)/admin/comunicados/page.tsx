import { EnviarComunicado } from "@/components/admin/EnviarComunicado";
import { NavAdmin } from "@/components/admin/NavAdmin";
import { exigirAdmin } from "@/lib/sessao";

export const metadata = { title: "Comunicados · Admin" };
export default async function Comunicados() {
  const s = await exigirAdmin();
  const { data } = await s.supabase.from("comunicados_admin").select("id,titulo,corpo,criada_em,destinatarios").order("criada_em", { ascending: false }).limit(20);
  const itens = (data ?? []) as { id: string; titulo: string; corpo: string; criada_em: string; destinatarios: number }[];
  return <div><h1 className="mb-6 font-titulo text-3xl text-ouro">Comunicados da Escola</h1><NavAdmin atual="/admin/comunicados" /><EnviarComunicado />
    <section className="mt-10 space-y-3"><h2 className="font-titulo text-xl text-ouro">Enviados recentemente</h2>{itens.length === 0 && <p className="text-cinza">Nenhum comunicado enviado.</p>}{itens.map((item) => <article key={item.id} className="vidro p-4"><h3 className="font-titulo text-ouro">{item.titulo}</h3><p className="mt-2 whitespace-pre-wrap font-leitura text-lg text-pergaminho/90">{item.corpo}</p><p className="mt-3 text-xs text-cinza">{new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Fortaleza" }).format(new Date(item.criada_em))} · {item.destinatarios} conta(s)</p></article>)}</section>
  </div>;
}
