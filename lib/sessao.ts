import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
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
  /** Nefertite, a voz que os ADMs conduzem pelo painel. Ninguém entra com ela. */
  nefertite: boolean;
  /** ADM cujas publicações ficam só no próprio perfil e para quem o segue. */
  fora_do_feed: boolean;
  links: LinkPerfil[];
};

/** De quem o bilhete diz ser. Sem valor de prova: serve só para já pedir o perfil enquanto o servidor confere o bilhete. */
function donoDoBilhete(jwt: string | undefined): string | null {
  try {
    const { sub } = JSON.parse(Buffer.from(jwt!.split(".")[1]!, "base64url").toString()) as { sub?: unknown };
    return typeof sub === "string" ? sub : null;
  } catch {
    return null;
  }
}

/**
 * Usuário logado + perfil, ou null. O banco fica longe do servidor (cerca de 200 ms por consulta): a conta é conferida e o
 * perfil é lido ao mesmo tempo, e o `cache` faz a moldura e a página usarem a mesma leitura.
 */
export const obterSessao = cache(async () => {
  const supabase = await criarClienteServidor();
  const jwt = (await supabase.auth.getSession()).data.session?.access_token;
  const id = donoDoBilhete(jwt);
  if (!id) return null;
  const [{ data }, { data: perfil }] = await Promise.all([supabase.auth.getUser(jwt), supabase.from("profiles").select("*").eq("id", id).single<Perfil>()]);
  if (data.user?.id !== id || !perfil) return null;
  return { supabase, user: data.user, perfil };
});

/** Exige rito completo; caso contrário redireciona para a etapa pendente. */
export async function exigirMembro() {
  const s = await obterSessao();
  if (!s) redirect("/");
  if (s.perfil.rito_etapa !== "completo") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  return s;
}

/** Nas páginas abertas: quem já é da Escola vai para a versão de dentro; os outros ficam. */
export async function levarParaDentro(caminho: string) {
  const s = await obterSessao();
  if (s?.perfil.rito_etapa === "completo") redirect(caminho);
}

export async function exigirAdmin() {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");
  if (s.perfil.papel !== "admin" || s.perfil.suspenso) redirect("/");
  return s;
}
