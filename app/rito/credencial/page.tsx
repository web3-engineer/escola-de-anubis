import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormCredencial } from "@/components/rito/FormCredencial";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Credencial" };

export default async function Credencial() {
  const s = await obterSessao();
  if (s) redirect(destinoPorEtapa(s.perfil.rito_etapa));
  if (!(await cookies()).get("anubis_convite")) redirect("/rito/convite");
  return (
    <>
      <Etapa n={2} titulo="A sua credencial">
        Escolha um codinome e uma senha. Sem e-mail, sem rastro fora daqui: é só isso que abre a porta da Escola para você.
      </Etapa>
      <FormCredencial />
    </>
  );
}
