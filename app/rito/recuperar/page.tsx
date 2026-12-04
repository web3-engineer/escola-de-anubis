import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { Recuperar } from "@/components/rito/Recuperar";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "Recuperar o acesso" };

export default async function RecuperarAcesso() {
  const s = await obterSessao();
  if (s) redirect(s.perfil.papel === "admin" && !s.perfil.suspenso && s.perfil.rito_etapa !== "completo" ? "/admin" : destinoPorEtapa(s.perfil.rito_etapa));
  return (
    <>
      <Etapa titulo="Reabrir a porta">Esqueceu a senha ou o codinome? A frase de seis palavras que você anotou traz a sua conta de volta.</Etapa>
      <Recuperar />
    </>
  );
}
