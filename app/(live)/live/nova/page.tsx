import { notFound, redirect } from "next/navigation";
import { Estudio } from "@/components/live/Estudio";
import { meuAutor } from "@/lib/forum/consultas";
import { bloqueadosPor, lerConversaLive, lerLive } from "@/lib/live/consultas";
import { liveLigada } from "@/lib/live/servidor";
import { podePublicar } from "@/lib/forum/casa";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Nova live" };

/**
 * A transmissão inteira acontece aqui. O Next pode recarregar os dados desta página no meio da live (por exemplo, quando a sessão
 * se renova): por isso ela devolve sempre o mesmo Estudio, sem desvio, e a câmera continua ligada.
 */
export default async function NovaLive({ searchParams }: PageProps<"/live/nova">) {
  const params = await searchParams;
  const s = await exigirMembro();
  if (!liveLigada()) notFound();
  if (s.perfil.suspenso) redirect("/forum");
  const [eu, bloqueados, { data: aberta }, { data: turma }] = await Promise.all([meuAutor(s), bloqueadosPor(s), s.supabase.from("lives").select("id").eq("dono", s.user.id).eq("estado", "ao_vivo").maybeSingle<{ id: string }>(), s.supabase.from("salas_aula_transmissoes").select("sala_id").eq("professor", s.user.id).maybeSingle()]);
  const [minha, conversa] = aberta ? await Promise.all([lerLive(s, aberta.id), lerConversaLive(s, aberta.id)]) : [null, undefined];
  return <Estudio eu={eu} publica={!turma && podePublicar(s.perfil)} privada={!!turma} abrirLousa={params.lousa === "1"} voltar={minha?.live} conversa={conversa} bloqueados={bloqueados} />;
}
