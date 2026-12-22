import { redirect } from "next/navigation";
import { RitoConvite } from "@/components/rito/RitoConvite";
import { codigoDaUrl } from "@/lib/rito/codigoDaUrl";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { portaAberta } from "@/lib/rito/porta";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "O rito de entrada" };

export default async function Convite({ searchParams }: { searchParams: Promise<{ codigo?: string | string[] }> }) {
  const s = await obterSessao();
  if (s && s.perfil.rito_etapa !== "convite") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return <RitoConvite portaAberta={portaAberta()} codigoInicial={codigoDaUrl((await searchParams).codigo)} />;
}
