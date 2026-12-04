"use server";

import { DateTime } from "luxon";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { aposLogin } from "@/lib/rito/aposLogin";
import { conferirSenha, emailInterno, normalizarCodinome } from "@/lib/rito/credencial";
import { fraseValida, gerarFrase, hashFrase, normalizarFrase } from "@/lib/rito/frase";
import { chaveDoPedido } from "@/lib/rito/ip";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoRecuperar = { erro?: string; codinome?: string; frase?: string; destino?: string; ok?: boolean };

/** Sempre a mesma resposta: não revela se a frase existe, se já foi usada ou se a conta é antiga. */
const ERRO_FRASE = "Essa frase não abre nenhuma conta.";
const ERRO_AGORA = "Não consegui conferir agora. Tente de novo em instantes.";

/** Registra a tentativa (por IP e no total). false = limite atingido; null = não deu para conferir. */
async function registrarTentativa(tipo: "frase" | "pedido"): Promise<boolean | null> {
  const chave = await chaveDoPedido(await headers());
  const { data, error } = await criarClienteAdmin().rpc("recuperacao_registrar", { p_chave: chave, p_tipo: tipo });
  if (error) return null;
  return data === true;
}

/**
 * "Tenho a frase": confere a frase, troca a senha, gera frase nova (a usada deixa de valer), entra e encerra as outras sessões.
 * A frase é trocada antes da senha, por um update condicionado ao hash antigo: de duas abas com a mesma frase, só uma passa.
 */
export async function recuperarComFrase(_: EstadoRecuperar, form: FormData): Promise<EstadoRecuperar> {
  const senha = String(form.get("senha") ?? "");
  const erroSenha = conferirSenha(senha, String(form.get("repetir") ?? ""));
  if (erroSenha) return { erro: erroSenha };

  // Antes de olhar a frase: lixo também conta como tentativa.
  const permitido = await registrarTentativa("frase");
  if (permitido === null) return { erro: ERRO_AGORA };
  if (!permitido) return { erro: "Muitas tentativas. Espere uma hora e tente de novo." };

  const normalizada = normalizarFrase(String(form.get("frase") ?? ""));
  if (!fraseValida(normalizada)) return { erro: ERRO_FRASE };
  const hashAntigo = await hashFrase(normalizada);

  const admin = criarClienteAdmin();
  const { data: dona } = await admin.from("recuperacao_frases").select("user_id").eq("frase_hash", hashAntigo).maybeSingle<{ user_id: string }>();
  if (!dona) return { erro: ERRO_FRASE };
  const id = dona.user_id;

  const { data: perfil } = await admin.from("profiles").select("codinome").eq("id", id).maybeSingle<{ codinome: string | null }>();
  const codinome = perfil?.codinome;
  if (!codinome) return { erro: ERRO_FRASE };

  const nova = gerarFrase();
  const hashNovo = await hashFrase(nova);
  const { data: trocadas, error: erroTroca } = await admin
    .from("recuperacao_frases")
    .update({ frase_hash: hashNovo, criada_em: new Date().toISOString() })
    .eq("user_id", id)
    .eq("frase_hash", hashAntigo)
    .select("user_id");
  if (erroTroca) return { erro: ERRO_AGORA };
  if (trocadas?.length !== 1) return { erro: ERRO_FRASE };

  const { error: erroSenhaNova } = await admin.auth.admin.updateUserById(id, { password: senha });
  if (erroSenhaNova) {
    // A senha continua a antiga: a frase anotada volta a valer.
    await admin.from("recuperacao_frases").update({ frase_hash: hashAntigo }).eq("user_id", id).eq("frase_hash", hashNovo);
    return { erro: "Não consegui trocar a senha agora. Tente de novo." };
  }

  // Daqui em diante a senha e a frase já mudaram: a frase nova precisa chegar à pessoa mesmo se a entrada falhar.
  const supabase = await criarClienteServidor();
  const { data: sessao, error: erroEntrar } = await supabase.auth.signInWithPassword({ email: emailInterno(codinome), password: senha });
  if (erroEntrar || !sessao.user) return { codinome, frase: nova, destino: "/rito/entrar" };
  await supabase.auth.signOut({ scope: "others" });
  return { codinome, frase: nova, destino: await aposLogin(supabase, sessao.user) };
}

const esquemaPedido = z.object({
  codinome: z
    .string()
    .transform(normalizarCodinome)
    .pipe(z.string().max(24, "O codinome tem no máximo 24 caracteres."))
    .transform((c) => c || null),
  contato: z.string().trim().min(1, "Deixe um contato para o guardião falar com você.").max(120, "O contato pode ter no máximo 120 caracteres."),
  mensagem: z
    .string()
    .trim()
    .max(500, "A mensagem pode ter no máximo 500 caracteres.")
    .transform((m) => m || null),
});

/** "Não tenho a frase": deixa um pedido para os guardiões. Nunca diz se o codinome existe. */
export async function pedirAjuda(_: EstadoRecuperar, form: FormData): Promise<EstadoRecuperar> {
  const r = esquemaPedido.safeParse({
    codinome: String(form.get("codinome") ?? ""),
    contato: String(form.get("contato") ?? ""),
    mensagem: String(form.get("mensagem") ?? ""),
  });
  if (!r.success) return { erro: r.error.issues[0]?.message ?? "Confira os dados do pedido." };

  const permitido = await registrarTentativa("pedido");
  if (permitido === null) return { erro: ERRO_AGORA };
  if (!permitido) return { erro: "Muitos pedidos por hoje. Tente de novo amanhã." };

  const admin = criarClienteAdmin();
  const { error } = await admin.from("recuperacao_pedidos").insert(r.data);
  if (error) return { erro: "Não consegui entregar o pedido agora. Tente de novo." };

  // Um aviso por admin por dia; o resto aparece só na lista. Falha aqui não derruba o pedido.
  // Insert simples, um por admin: o índice único (user_id, tipo, dia) é parcial (`where tipo <> 'comunicado'`) e não
  // serve de alvo para ON CONFLICT via PostgREST; 23505 = esse admin já foi avisado hoje, e não impede o próximo.
  try {
    const { data: admins } = await admin.from("profiles").select("id").eq("papel", "admin").eq("suspenso", false);
    const dia = DateTime.now().setZone("America/Sao_Paulo").toISODate()!;
    for (const { id } of (admins ?? []) as { id: string }[]) {
      const { error: erroAviso } = await admin.from("notificacoes").insert({
        user_id: id,
        tipo: "recuperacao",
        titulo: "Pedido de acesso",
        corpo: "Alguém pediu ajuda para voltar à Escola. Veja os pedidos em Membros.",
        href: "/admin/membros#pedidos",
        dia,
      });
      if (erroAviso && erroAviso.code !== "23505") console.error("[recuperacao] aviso aos admins", erroAviso.code);
    }
  } catch {
    // O pedido já está gravado; o admin o vê na lista mesmo sem aviso.
  }
  return { ok: true };
}

/** Primeira frase (etapa /rito/frase): gera só se ainda não houver; recarregar a página não troca a frase anotada. */
export async function gerarFraseInicial(): Promise<{ frase?: string; jaTem?: boolean }> {
  const s = await obterSessao();
  if (!s) redirect("/rito/entrar");

  const admin = criarClienteAdmin();
  const { data: existente } = await admin.from("recuperacao_frases").select("user_id").eq("user_id", s.user.id).maybeSingle();
  if (existente) return { jaTem: true };

  const frase = gerarFrase();
  const { error } = await admin.from("recuperacao_frases").insert({ user_id: s.user.id, frase_hash: await hashFrase(frase) });
  if (error?.code === "23505") return { jaTem: true };
  if (error) return {};
  return { frase };
}

/** Minha conta: gera outra frase (a anterior deixa de valer), confirmando a senha atual. */
export async function trocarMinhaFrase(senhaAtual: string): Promise<{ frase?: string; erro?: string }> {
  const s = await obterSessao();
  const codinome = s?.perfil.codinome;
  if (!s || !codinome) return { erro: "A frase de recuperação é só para contas com codinome e senha." };
  if (typeof senhaAtual !== "string" || !senhaAtual || senhaAtual.length > 72) return { erro: "A senha atual não confere." };

  // Cliente próprio, sem sessão persistida: conferir a senha não mexe nos cookies de quem está logado.
  const verificador = criarClienteAdmin();
  const { data, error } = await verificador.auth.signInWithPassword({ email: emailInterno(codinome), password: senhaAtual });
  if (error?.status === 429) return { erro: "Muitas tentativas. Espere alguns minutos e tente de novo." };
  if (error || data.user?.id !== s.user.id) return { erro: "A senha atual não confere." };
  // Encerra só a sessão aberta para conferir (as do membro continuam).
  await verificador.auth.signOut({ scope: "local" });

  // Outro cliente: o verificador agora carrega o token do membro, não o service role.
  const frase = gerarFrase();
  const { error: erroGravar } = await criarClienteAdmin()
    .from("recuperacao_frases")
    .upsert({ user_id: s.user.id, frase_hash: await hashFrase(frase), criada_em: new Date().toISOString() }, { onConflict: "user_id" });
  if (erroGravar) return { erro: "Não consegui gerar a frase agora. Tente de novo." };
  return { frase };
}
