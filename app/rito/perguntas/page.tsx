import { redirect } from "next/navigation";
import { Etapa } from "@/components/rito/Etapa";
import { FormPerguntas } from "@/components/rito/FormPerguntas";
import { PERGUNTAS } from "@/lib/desperto/perguntas";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "As sete perguntas" };

export default async function Perguntas() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "perguntas") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return (
    <>
      <Etapa n={4} titulo="As sete perguntas">
        Responda com a primeira coisa que vier. Não há resposta certa: há o capítulo em que você está.
      </Etapa>
      <FormPerguntas perguntas={PERGUNTAS} />
    </>
  );
}
