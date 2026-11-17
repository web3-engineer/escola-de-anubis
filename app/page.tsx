import { redirect } from "next/navigation";
import { Portal } from "@/components/portal/Portal";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export default async function Inicio() {
  const s = await obterSessao();
  if (s) redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return <Portal />;
}
