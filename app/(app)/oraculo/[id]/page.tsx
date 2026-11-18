import { notFound } from "next/navigation";
import { Chat, type Troca } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { separarCamadas } from "@/lib/oraculo/camadas";
import { exigirMembro } from "@/lib/sessao";
import { listarConversas, mapaVerbetes, restantesHoje } from "../dados";

export const metadata = { title: "Oráculo 3AM" };

export default async function Conversa({ params }: PageProps<"/oraculo/[id]">) {
  const { id } = await params;
  const s = await exigirMembro();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: thread } = await s.supabase.from("oracle_threads").select("id, titulo").eq("id", id).maybeSingle();
  if (!thread) notFound();
  const [{ data: msgs }, conversas, restantes] = await Promise.all([
    s.supabase.from("oracle_messages").select("papel, texto, links_validos").eq("thread_id", id).order("criado_em"),
    listarConversas(s),
    restantesHoje(s),
  ]);
  const trocas: Troca[] = [];
  const linhas = (msgs ?? []) as { papel: string; texto: string | null; links_validos: string[] | null }[];
  const links = linhas.flatMap((m) => m.links_validos ?? []);
  for (const m of linhas) {
    if (m.papel === "user") trocas.push({ pergunta: m.texto ?? "", camadas: null, texto: "", links });
    else if (trocas.length) {
      const t = trocas[trocas.length - 1]!;
      t.texto = m.texto ?? "";
      t.camadas = separarCamadas(t.texto);
    }
  }
  return (
    <div>
      <h1 className="mb-6 font-titulo text-[1.6rem] tracking-[0.03em] text-ouro">Oráculo 3AM</h1>
      <ListaConversas conversas={conversas} atual={id} />
      <Chat threadId={id} trocas={trocas} verbetes={mapaVerbetes()} restantes={restantes} />
    </div>
  );
}
