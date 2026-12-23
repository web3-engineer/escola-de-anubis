import { notFound } from "next/navigation";
import { Conversa } from "@/components/mensagens/Conversa";
import { lerConversa, lerMensagens } from "@/lib/mensagens/consultas";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Conversa" };

export default async function PaginaConversa({ params }: PageProps<"/mensagens/[id]">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const [conversa, mensagens] = await Promise.all([lerConversa(s, id), lerMensagens(s, id)]);
  if (!conversa) notFound();
  return <Conversa key={id} conversa={conversa} iniciais={mensagens} eu={s.user.id} />;
}
