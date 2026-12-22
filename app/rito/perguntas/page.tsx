import { redirect } from "next/navigation";
import { RitoPerguntas } from "@/components/rito/RitoPerguntas";
import { PERGUNTAS_PADRAO } from "@/lib/desperto/perguntas";
import { lerPerguntas } from "@/lib/desperto/perguntas.servidor";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

export const metadata = { title: "O rito de entrada" };

export default async function Perguntas() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.rito_etapa !== "perguntas") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return <RitoPerguntas perguntas={await lerPerguntas().catch(() => PERGUNTAS_PADRAO)} />;
}
