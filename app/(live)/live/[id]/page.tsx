import { notFound } from "next/navigation";
import { Estudio } from "@/components/live/Estudio";
import { Fim, Sala } from "@/components/live/Sala";
import { meuAutor } from "@/lib/forum/consultas";
import { resumoDaLive } from "@/lib/live/acoes";
import { bloqueadosPor, lerConversaLive, lerLive } from "@/lib/live/consultas";
import { liveLigada } from "@/lib/live/servidor";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Ao vivo" };

export default async function Live({ params, searchParams }: PageProps<"/live/[id]">) {
  const { id } = await params;
  const consulta = await searchParams;
  if (!/^[0-9a-f-]{36}$/.test(id) || !liveLigada()) notFound();
  const s = await exigirMembro();
  const achada = await lerLive(s, id);
  if (!achada || achada.live.estado === "preparando") notFound();
  const { live, mural } = achada;
  const souDono = live.dono.id === s.user.id;
  if (live.estado === "encerrada") return <Fim live={live} souDono={souDono} mural={mural} resumo={souDono ? await resumoDaLive(id) : null} />;
  const [eu, conversa, bloqueados, { data: sigo }, { data: turma }] = await Promise.all([
    meuAutor(s),
    lerConversaLive(s, id),
    bloqueadosPor(s),
    s.supabase.from("follows").select("seguido").eq("seguidor", s.user.id).eq("seguido", live.dono.id).maybeSingle(),
    s.supabase.from("salas_aula_transmissoes").select("sala_id").eq("professor", s.user.id).maybeSingle(),
    // Quem abriu a live já atendeu ao aviso dela.
    s.supabase.from("notificacoes").update({ lida_em: new Date().toISOString() }).eq("href", `/live/${id}`).is("lida_em", null),
  ]);
  return souDono ? <Estudio eu={eu} privada={!!turma} abrirLousa={consulta.lousa === "1"} voltar={live} conversa={conversa} bloqueados={bloqueados} /> : <Sala live={live} conversa={conversa} eu={eu} sigo={!!sigo} bloqueados={bloqueados} />;
}
