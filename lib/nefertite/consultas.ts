import "server-only";
import { cache } from "react";
import { comAvatar } from "@/lib/forum/fotos";
import type { exigirMembro } from "@/lib/sessao";

type Sessao = Awaited<ReturnType<typeof exigirMembro>>;
export type ContaNefertite = { id: string; nome_exibicao: string; avatar_url: string | null; bio: string | null; suspenso: boolean };

/** A conta Nefertite, para quem é ADM. Null para os outros e enquanto ela não existe. */
export const contaNefertite = cache(async (s: Sessao): Promise<ContaNefertite | null> => {
  if (s.perfil.papel !== "admin") return null;
  const { data } = await s.supabase.from("profiles").select("id, nome_exibicao, avatar_url, bio, suspenso").eq("nefertite", true).maybeSingle<ContaNefertite>();
  return data ? (await comAvatar(s.supabase, [data]))[0]! : null;
});
