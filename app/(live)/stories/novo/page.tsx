import { redirect } from "next/navigation";
import { NovoStory } from "@/components/stories/NovoStory";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Novo story" };

export default async function PaginaNovoStory() {
  const s = await exigirMembro();
  if (s.perfil.suspenso) redirect("/forum");
  return <NovoStory userId={s.user.id} voltar="/forum" />;
}
