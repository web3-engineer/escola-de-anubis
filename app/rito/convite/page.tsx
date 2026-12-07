import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormConvite } from "@/components/rito/FormConvite";
import { codigoDaUrl } from "@/lib/rito/codigoDaUrl";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { portaAberta } from "@/lib/rito/porta";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Convite" };

export default async function Convite({ searchParams }: { searchParams: Promise<{ codigo?: string | string[] }> }) {
  const s = await obterSessao();
  if (s && s.perfil.rito_etapa !== "convite") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return (
    <>
      <Etapa n={1} titulo="O convite">
        {portaAberta()
          ? "Por enquanto a porta está aberta para os primeiros da casa. Se alguém te deu um código, use-o; se não, atravesse assim mesmo."
          : "A Escola não tem porta aberta. Alguém da casa te deu um código: é por ele que você atravessa."}
      </Etapa>
      <FormConvite portaAberta={portaAberta()} codigoInicial={codigoDaUrl((await searchParams).codigo)} />
    </>
  );
}
