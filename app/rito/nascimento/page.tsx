import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormNascimento, type Inicial } from "@/components/rito/FormNascimento";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Nascimento" };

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
    nome: s.perfil.nome_exibicao ?? "",
    ...(b ? { data: b.data, hora: b.hora?.slice(0, 5) ?? null, cidade: { rotulo: b.cidade, lat: b.lat, lon: b.lon, fuso: b.fuso_iana } } : {}),
  };

  return (
    <>
      <Etapa n={3} titulo="O céu do seu nascimento">
        Data, hora e cidade. Com isso desenhamos o seu Selo. Só você vê esses dados.
      </Etapa>
      <FormNascimento inicial={inicial} />
    </>
  );
}
