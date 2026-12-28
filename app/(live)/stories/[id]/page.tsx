import { notFound, redirect } from "next/navigation";
import { VerStories } from "@/components/stories/VerStories";
import { exigirMembro } from "@/lib/sessao";
import { rodaDeStories, storiesDe } from "@/lib/stories/consultas";
import { filaDe } from "@/lib/stories/tipos";

export const metadata = { title: "Stories" };

/** `de=perfil`: veio do perfil, vê só os daquela pessoa e volta para lá. */
export default async function PaginaStories({ params, searchParams }: PageProps<"/stories/[id]">) {
  const [{ id }, { de }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const s = await exigirMembro();
  const voltar = de === "perfil" ? `/membro/${id}` : "/forum";
  const [roda, inicial] = await Promise.all([rodaDeStories(s, de !== "perfil"), storiesDe(s, id)]);
  const fila = filaDe(roda, id, s.user.id);
  if (!fila.length || !inicial.length) redirect(voltar);
  return <VerStories fila={de === "perfil" ? fila.slice(0, 1) : fila} inicial={inicial} eu={s.user.id} voltar={voltar} />;
}
