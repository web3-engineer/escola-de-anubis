"use server";

import { revalidatePath } from "next/cache";
import { conferirCodinome, conferirSenha, emailInterno, normalizarCodinome } from "@/lib/rito/credencial";
import { exigirAdmin } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

export type EstadoMural = { erro?: string; criada?: string };

/** A conta de quem está no painel passa a ser a conta Anúbis. */
export async function falarComoAnubis(): Promise<EstadoMural> {
  const s = await exigirAdmin();
  const { error } = await criarClienteAdmin().rpc("definir_anubis", { p_id: s.user.id });
  if (error) return { erro: "Não consegui agora. Tente de novo." };
  revalidatePath("/", "layout");
  return {};
}

/** Cria a conta Anúbis, com codinome e senha escolhidos por quem cuida da Escola. Ela nasce admin e faz o próprio rito. */
export async function criarContaAnubis(_: EstadoMural, form: FormData): Promise<EstadoMural> {
  await exigirAdmin();
  const codinome = normalizarCodinome(String(form.get("codinome") ?? ""));
  const senha = String(form.get("senha") ?? "");
  const erro = conferirCodinome(codinome) ?? conferirSenha(senha, String(form.get("repetir") ?? ""));
  if (erro) return { erro };
  const admin = criarClienteAdmin();
  const { data, error } = await admin.auth.admin.createUser({ email: emailInterno(codinome), password: senha, email_confirm: true });
  if (error || !data.user) return { erro: error?.code === "email_exists" || error?.status === 422 ? "Já existe uma conta com este codinome. Entre com ela e, aqui, toque em usar esta conta." : "Não consegui criar a conta agora. Tente de novo." };
  const { error: e1 } = await admin.from("profiles").update({ rito_etapa: "nascimento", maior_18_em: new Date().toISOString() }).eq("id", data.user.id);
  const { error: e2 } = e1 ? { error: e1 } : await admin.rpc("definir_anubis", { p_id: data.user.id });
  if (e2) {
    // Pela metade ela não serve: sai, para tentar de novo com o mesmo codinome.
    await admin.auth.admin.deleteUser(data.user.id);
    return { erro: "Não consegui criar a conta agora. Tente de novo." };
  }
  revalidatePath("/", "layout");
  return { criada: codinome };
}
