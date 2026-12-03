import { notFound } from "next/navigation";
import { Chat, type Troca } from "@/components/oraculo/Chat";
import { ListaConversas } from "@/components/oraculo/ListaConversas";
import { separarCamadas } from "@/lib/oraculo/camadas";
import { selosDoTurno } from "@/lib/oraculo/selos";
import { exigirMembro } from "@/lib/sessao";
import { listarConversas, mapaVerbetes, restantesHoje } from "../dados";

export const metadata = { title: "Oráculo" };

export default async function Conversa({ params }: PageProps<"/oraculo/[id]">) {
  const { id } = await params;
  const s = await exigirMembro();
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { data: thread } = await s.supabase.from("oracle_threads").select("id, titulo").eq("id", id).maybeSingle();
  if (!thread) notFound();
  const [{ data: msgs, error: erroMensagens }, conversas, restantes] = await Promise.all([
    s.supabase.from("oracle_messages").select("papel, texto, links_validos, conteudo").eq("thread_id", id).order("criado_em").order("papel", { ascending: false }),
    listarConversas(s),
    restantesHoje(s),
  ]);
  if (erroMensagens) throw new Error("Não foi possível carregar as mensagens da conversa.");
  const trocas: Troca[] = [];
  const linhas = (msgs ?? []) as { papel: string; texto: string | null; links_validos: string[] | null; conteudo: unknown }[];

  for (const m of linhas) {
    if (m.papel === "user") trocas.push({ pergunta: m.texto ?? "", camadas: null, texto: "", links: [], selos: [] });
    else if (trocas.length) {
      const t = trocas[trocas.length - 1]!;
      t.texto = m.texto ?? "";
      t.camadas = separarCamadas(t.texto);
      t.links = linhas.flatMap((mensagem) => mensagem.links_validos ?? []);
      t.selos = Array.isArray(m.conteudo) ? selosDoTurno(m.conteudo) : [];
    }
  }
  return (
    <div>
      <h1 className="sr-only">Oráculo</h1>
      <Chat key={id} threadId={id} trocas={trocas} verbetes={mapaVerbetes()} restantes={restantes} />
      <div className="mt-10"><ListaConversas conversas={conversas} atual={id} /></div>
    </div>
  );
}
