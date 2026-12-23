import { notFound, redirect } from "next/navigation";
import { Conversa } from "@/components/mensagens/Conversa";
import { comAvatar } from "@/lib/forum/fotos";
import type { Autor } from "@/lib/forum/tipos";
import { conversaCom } from "@/lib/mensagens/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Nova conversa" };

/** Escrever para alguém: abre a conversa que já existe ou uma em branco, que nasce com a primeira mensagem. */
export default async function ConversaCom({ params }: PageProps<"/mensagens/com/[uid]">) {
  const { uid } = await params;
  if (!/^[0-9a-f-]{36}$/.test(uid)) notFound();
  const s = await exigirMembro();
  if (uid === s.user.id) redirect("/mensagens");
  const existe = await conversaCom(s, uid);
  if (existe) redirect(`/mensagens/${existe.id}`);
  const { data } = await s.supabase.rpc("autores_publicos", { ids: [uid] });
  const [outro] = await comAvatar(s.supabase, (data ?? []) as Autor[]);
  if (!outro) notFound();
  return <Conversa conversa={{ id: null, outro, estado: "pendente", comecei: true, bloqueada: false, ultimaEm: null, ultimoTexto: null, ultimaMinha: false, naoLidas: 0, vista: null }} iniciais={[]} eu={s.user.id} />;
}
