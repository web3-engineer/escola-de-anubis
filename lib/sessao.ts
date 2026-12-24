import "server-only";
import { redirect } from "next/navigation";
import type { LinkPerfil } from "@/lib/forum/links";
import { destinoPorEtapa, type EtapaRito } from "@/lib/rito/destino";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type Perfil = {
  id: string;
  nome_exibicao: string;
  codinome: string | null;
  avatar_url: string | null;
  bio: string | null;
  interesses: string[];
  papel: "membro" | "admin";
  alquimia_status: "nenhum" | "pendente" | "aprovado" | "recusado";
  alquimia_salas: ("a" | "b")[];
  rito_etapa: EtapaRito;
  capitulo: number | null;
  visibilidade: Record<string, boolean>;
  suspenso: boolean;
  /** A conta Anúbis, a voz do feed principal. */
  voz: boolean;
  /** A conta A Testemunha, a segunda voz do feed: o que o mundo vive, com fonte. */
  testemunha: boolean;
  links: LinkPerfil[];
};

/** Usuário logado + perfil, ou null. */
export async function obterSessao() {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: perfil } = await supabase.from("profiles").select("*").eq("id", data.user.id).single<Perfil>();
  if (!perfil) return null;
  return { supabase, user: data.user, perfil };
}

/** Exige rito completo; caso contrário redireciona para a etapa pendente. */
export async function exigirMembro() {
  const s = await obterSessao();
  if (!s) redirect("/");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return s;
}

export async function exigirAdmin() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.papel !== "admin" || s.perfil.suspenso) redirect("/");
  return s;
}
