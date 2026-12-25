import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Landing } from "@/components/landing/Landing";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { obterSessao } from "@/lib/sessao";

const descricao = "Uma escola digital onde Anúbis é o professor: oráculo, biblioteca, mapa astral e uma igreja.";

export const metadata: Metadata = {
  title: { absolute: "Escola de Anúbis · Encontre o seu mestre interior" },
  description: descricao,
  openGraph: { title: "Encontre o seu mestre interior", description: descricao, siteName: "Escola de Anúbis", locale: "pt_BR", type: "website" },
};

/** Quem já entrou vai direto para dentro da Escola; com `?conhecer` (PAGINA_INICIAL), vê a página e o caminho de volta. */
export default async function Inicio({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [s, busca] = await Promise.all([obterSessao(), searchParams]);
  if (!s) return <Landing />;
  const destino = s.perfil.papel === "admin" && !s.perfil.suspenso && s.perfil.rito_etapa !== "completo" ? "/admin" : destinoPorEtapa(s.perfil.rito_etapa);
  if (!("conhecer" in busca)) redirect(destino);
  return <Landing voltar={{ href: destino, nome: destino === "/templo" ? "Voltar ao Templo" : destino === "/admin" ? "Voltar ao painel" : "Continuar o meu rito" }} />;
}
