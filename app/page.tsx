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

export default async function Inicio() {
  const s = await obterSessao();
  if (s) redirect(s.perfil.papel === "admin" && !s.perfil.suspenso && s.perfil.rito_etapa !== "completo" ? "/admin" : destinoPorEtapa(s.perfil.rito_etapa));
  return <Landing />;
}
