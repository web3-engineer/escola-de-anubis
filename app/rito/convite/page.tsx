import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormConvite } from "@/components/rito/FormConvite";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Convite" };

export default async function Convite() {
  const s = await obterSessao();
  if (s && s.perfil.rito_etapa !== "convite") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return (
    <>
      <Etapa n={1} titulo="O convite">
        A Escola não tem porta aberta. Alguém da casa te deu um código: é por ele que você atravessa.
      </Etapa>
      <FormConvite />
    </>
  );
}
