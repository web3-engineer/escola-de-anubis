"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { MAX_BIO } from "@/lib/forum/interesses";
import { emailInterno } from "@/lib/rito/credencial";
import { exigirAdmin } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type EstadoNefertite = { erro?: string; salvoEm?: number };
const NAO_DEU = "Não consegui agora. Tente de novo.";

/** Cria a conta de Nefertite. A senha é sorteada e jogada fora: ninguém entra com ela, os ADMs publicam pelo painel. */
export async function criarNefertite(): Promise<{ erro?: string }> {
  await exigirAdmin();
  const sb = criarClienteAdmin();
  const { data: ja } = await sb.from("profiles").select("id").eq("nefertite", true).maybeSingle();
  if (!ja) {
    // O codinome pode já ser de um membro: o segundo só a Escola usa.
    let id: string | undefined;
    for (const codinome of ["nefertite", "nefertite.da.escola"]) {
      const { data, error } = await sb.auth.admin.createUser({ email: emailInterno(codinome), password: randomBytes(36).toString("base64url"), email_confirm: true });
      id = data.user?.id;
      if (id || !(error?.code === "email_exists" || error?.status === 422)) break;
    }
    if (!id) return { erro: NAO_DEU };
    const { error } = await sb.rpc("definir_nefertite", { p_id: id });
    if (error) {
      // Pela metade ela não serve (ou outro ADM criou no mesmo instante).
      await sb.auth.admin.deleteUser(id);
      return { erro: NAO_DEU };
    }
  }
  revalidatePath("/", "layout");
  return {};
}

/** A foto e a bio de Nefertite. `avatar`: "" mantém, "remover" tira, ou o caminho da foto que o ADM acabou de subir na pasta dele. */
export async function salvarNefertite(_: EstadoNefertite, form: FormData): Promise<EstadoNefertite> {
  const s = await exigirAdmin();
  const bio = String(form.get("bio") ?? "").trim();
  if (bio.length > MAX_BIO) return { erro: `A bio pode ter até ${MAX_BIO} letras.` };
  const avatar = String(form.get("avatar") ?? "");
  if (avatar && avatar !== "remover" && !avatar.startsWith(`${s.user.id}/avatar-`)) return { erro: "Foto inválida." };
  const sb = criarClienteAdmin();
  const { data: ela } = await sb.from("profiles").select("id, avatar_url").eq("nefertite", true).maybeSingle<{ id: string; avatar_url: string | null }>();
  if (!ela) return { erro: NAO_DEU };
  let nova: string | null = null;
  if (avatar && avatar !== "remover") {
    nova = `${ela.id}/${avatar.slice(avatar.indexOf("/") + 1)}`;
    const { error } = await sb.storage.from("fotos").move(avatar, nova);
    if (error) return { erro: "A foto não foi aceita. Escolha de novo." };
  }
  const { error } = await sb.from("profiles").update({ bio: bio || null, ...(avatar ? { avatar_url: nova && `fotos/${nova}` } : {}) }).eq("id", ela.id);
  if (error) return { erro: NAO_DEU };
  if (avatar && ela.avatar_url?.startsWith(`fotos/${ela.id}/`)) await sb.storage.from("fotos").remove([ela.avatar_url.slice("fotos/".length)]);
  revalidatePath("/", "layout");
  return { salvoEm: Date.now() };
}
