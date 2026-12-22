import { MeuSelo } from "@/components/selo/MeuSelo";
import type { Mapa } from "@/lib/astro/tipos";
import { exigirMembro } from "@/lib/sessao";

export const metadata = { title: "Meu Selo" };

export default async function Selo() {
  const s = await exigirMembro();
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) return <p className="text-cinza">Seu mapa ainda não foi calculado. Volte ao rito para informar o nascimento.</p>;
  return <MeuSelo nome={s.perfil.nome_exibicao} mapa={data.dados} capitulo={s.perfil.capitulo ?? 1} />;
}
