import { redirect } from "next/navigation";
import { Revelacao } from "@/components/rito/Revelacao";
import type { Mapa } from "@/lib/astro/tipos";
import { capitulo } from "@/lib/desperto/capitulos";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Seu Selo" };

export default async function Selo() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  const { data } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!data) redirect("/rito/nascimento");
  return <Revelacao nome={s.perfil.nome_exibicao} mapa={data.dados} capitulo={capitulo(s.perfil.capitulo ?? 1)} />;
}
