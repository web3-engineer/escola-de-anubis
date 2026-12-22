import { redirect } from "next/navigation";
import { RitoNascimento, type Inicial } from "@/components/rito/RitoNascimento";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "O céu do seu nascimento" };

export default async function Nascimento() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa === "convite") redirect("/rito/convite");

  const { data: b } = await s.supabase
    .from("birth_data")
    .select("data, hora, cidade, lat, lon, fuso_iana")
    .eq("user_id", s.user.id)
    .maybeSingle<{ data: string; hora: string | null; cidade: string; lat: number; lon: number; fuso_iana: string }>();

  const inicial: Inicial = {
    // "Centelha" é o nome provisório de toda conta nova: aqui a pessoa escolhe o seu.
    nome: s.perfil.nome_exibicao === "Centelha" && s.perfil.rito_etapa !== "completo" ? "" : s.perfil.nome_exibicao,
    ...(b ? { data: b.data, hora: b.hora?.slice(0, 5) ?? null, cidade: { rotulo: b.cidade, lat: b.lat, lon: b.lon, fuso: b.fuso_iana } } : {}),
  };

  return <RitoNascimento inicial={inicial} refazer={s.perfil.rito_etapa === "completo"} />;
}
