import { redirect } from "next/navigation";
import { RitoInstalar } from "@/components/rito/RitoInstalar";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Leve a Escola com você" };

export default async function InstalarNoRito() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return <RitoInstalar />;
}
