import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { RitoCredencial } from "@/components/rito/RitoCredencial";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "O rito de entrada" };

export default async function Credencial() {
  const s = await obterSessao();
  if (s) redirect(destinoPorEtapa(s.perfil.rito_etapa));
  if (!(await cookies()).get("anubis_convite")) redirect("/rito/convite");
  return <RitoCredencial />;
}
