"use server";

import { ehNomeDaCasa, NOME_RESERVADO } from "@/lib/forum/casa";
import { DateTime } from "luxon";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { calcularMapa } from "@/lib/astro/mapa";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import { assinaturaDasPerguntas } from "@/lib/desperto/perguntas";
import { lerPerguntas } from "@/lib/desperto/perguntas.servidor";
import { pontuarCapitulo } from "@/lib/desperto/pontuar";
import { conferirCodinome, conferirSenha, emailInterno, NOME_MAX, normalizarCodinome } from "@/lib/rito/credencial";
import { aposLogin } from "@/lib/rito/aposLogin";
import { AVISO_FRASE } from "@/lib/rito/fraseInicial.servidor";
import { destinoPorEtapa } from "@/lib/rito/destino";
import { portaAberta, SEM_CONVITE } from "@/lib/rito/porta";
import { obterSessao } from "@/lib/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** `campo` diz em qual cartão o erro aparece. */
export type EstadoForm = { erro?: string; campo?: string };

const falha = (erro: string, campo?: string): EstadoForm => ({ erro, campo });

const COOKIE_CONVITE = "anubis_convite";

export async function validarConvite(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const codigo = String(form.get("codigo") ?? "").trim().toUpperCase();
  const semConvite = !codigo && portaAberta();
  if (!codigo && !semConvite) return falha("Digite o código do convite.", "codigo");
  if (form.get("maior18") !== "on") return falha("A Escola é só para maiores de 18 anos. Confirme para continuar.", "principios");
  if (form.get("termos") !== "on") return falha("Para entrar, aceite os princípios da Escola.", "principios");

  const loja = await cookies();
  const opcoesCookie = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", maxAge: 60 * 60 * 24, path: "/" };
  if (semConvite) {
    const s = await obterSessao();
    if (s) {
      await abrirSemConvite(s.user.id);
      redirect("/rito/nascimento");
    }
    loja.set(COOKIE_CONVITE, SEM_CONVITE, opcoesCookie);
    redirect("/rito/credencial");
  }

  const supabase = await criarClienteServidor();
  const { data: valido, error } = await supabase.rpc("convite_valido", { codigo });
  if (error) return falha("Não consegui conferir o convite agora. Tente de novo em instantes.");
  if (!valido) return falha("Esse convite não existe, já foi usado ou expirou. Peça um novo a quem te convidou.", "codigo");

  loja.set(COOKIE_CONVITE, codigo, opcoesCookie);

  // Já logado (ex.: entrou pelo Google antes do convite): consome direto.
  const s = await obterSessao();
  if (s) {
    const { data: ok } = await s.supabase.rpc("usar_convite", { codigo });
    if (!ok) return falha("Esse convite não pôde ser usado. Peça um novo a quem te convidou.", "codigo");
    loja.delete(COOKIE_CONVITE);
    redirect("/rito/nascimento");
  }
  redirect("/rito/credencial");
}

/** Porta aberta: faz o que o convite faria (sai da etapa "convite", com a confirmação de 18+ dada no formulário). */
async function abrirSemConvite(id: string) {
  await criarClienteAdmin()
    .from("profiles")
    .update({ rito_etapa: "nascimento", maior_18_em: new Date().toISOString() })
    .eq("id", id)
    .eq("rito_etapa", "convite");
}

/**
 * Segunda etapa do rito: com o convite já conferido (cookie), a pessoa escolhe nome e senha. O nome é um só: é
 * o que a tribo vê (`nome_exibicao`) e, normalizado, o codinome com que ela entra.
 * O servidor cria a conta confirmada (sem e-mail de verdade), consome o convite e abre a sessão.
 */
export async function criarCredencial(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const loja = await cookies();
  const convite = loja.get(COOKIE_CONVITE)?.value;
  if (!convite) redirect("/rito/convite");

  const nome = String(form.get("nome") ?? "").trim().replace(/\s+/g, " ").slice(0, NOME_MAX);
  const codinome = normalizarCodinome(nome);
  const senha = String(form.get("senha") ?? "");
  const erroCodinome = conferirCodinome(codinome);
  if (erroCodinome) return falha(erroCodinome, "nome");
  if (ehNomeDaCasa(nome)) return falha(NOME_RESERVADO, "nome");
  const erroSenha = conferirSenha(senha, String(form.get("repetir") ?? ""));
  if (erroSenha) return falha(erroSenha, "senha");

  const semConvite = convite === SEM_CONVITE;
  if (semConvite && !portaAberta()) {
    loja.delete(COOKIE_CONVITE);
    redirect("/rito/convite");
  }

  const supabase = await criarClienteServidor();
  const { data: valido } = semConvite ? { data: true } : await supabase.rpc("convite_valido", { codigo: convite });
  if (!valido) {
    loja.delete(COOKIE_CONVITE);
    return falha("Esse convite já foi usado ou expirou. Peça um novo a quem te convidou.");
  }

  const admin = criarClienteAdmin();
  const { data: criado, error } = await admin.auth.admin.createUser({ email: emailInterno(codinome), password: senha, email_confirm: true });
  if (error || !criado.user) {
    const jaExiste = error?.code === "email_exists" || error?.status === 422;
    return jaExiste
      ? falha("Esse nome já tem dono na Escola. Escolha outro ou acrescente algo a ele.", "nome")
      : falha("Não consegui criar a sua credencial agora. Tente de novo.", "senha");
  }

  if (semConvite) await abrirSemConvite(criado.user.id);
  const { data: entregue } = semConvite ? { data: true } : await admin.rpc("entregar_convite", { codigo: convite, alvo: criado.user.id });
  if (!entregue) {
    await admin.auth.admin.deleteUser(criado.user.id);
    loja.delete(COOKIE_CONVITE);
    return falha("Esse convite acabou de ser usado. Peça um novo a quem te convidou.");
  }
  loja.delete(COOKIE_CONVITE);

  // A conta nasce como "Centelha". Se este passo falhar, o cartão do nome aparece no nascimento e a pessoa o escreve lá.
  const { error: erroNome } = await admin.from("profiles").update({ nome_exibicao: nome }).eq("id", criado.user.id);
  if (erroNome) console.error("[rito] nome", erroNome.code);

  const { data: sessao, error: erroEntrar } = await supabase.auth.signInWithPassword({ email: emailInterno(codinome), password: senha });
  if (erroEntrar || !sessao.user) redirect("/rito/entrar?criada=1");
  redirect("/rito/nascimento");
}

/** Depois que o navegador confere codinome e senha: diz para onde a pessoa vai. */
export async function depoisDeEntrar(): Promise<string> {
  const s = await obterSessao();
  if (!s) return "/rito/entrar";
  if (s.perfil.papel === "admin" && !s.perfil.suspenso && s.perfil.rito_etapa !== "completo") return "/admin";
  return aposLogin(s.supabase, s.user);
}

const esquemaNascimento = z.object({
  nome: z.string().trim().min(1, "Diga como quer ser chamado na Escola.").max(60),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Data de nascimento inválida."),
  hora: z.string().regex(/^\d{2}:\d{2}$/).nullable(),
  cidade: z.string().trim().min(2, "Escolha a cidade na lista."),
  lat: z.coerce.number().min(-90).max(90),
  lon: z.coerce.number().min(-180).max(180),
  fuso: z.string().min(3, "Escolha a cidade na lista."),
});

/** Dados que a página guarda em `charts.dados`: o mapa mais o signo do ascendente, para o perfil público. */
export type DadosMapa = Mapa & { ascSigno: string | null };

export async function salvarNascimento(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  const s = await obterSessao();
  if (!s) redirect("/");
  if (s.perfil.rito_etapa === "convite") redirect("/rito/convite");

  const semHora = form.get("semHora") === "on";
  const r = esquemaNascimento.safeParse({
    nome: form.get("nome"),
    data: form.get("data"),
    hora: semHora ? null : form.get("hora") || null,
    cidade: form.get("cidade"),
    lat: form.get("lat"),
    lon: form.get("lon"),
    fuso: form.get("fuso"),
  });
  if (!r.success) {
    const campo = String(r.error.issues[0]?.path[0] ?? "cidade");
    return falha(r.error.issues[0]?.message ?? "Confira os dados.", ["nome", "data", "hora"].includes(campo) ? campo : "cidade");
  }
  const d = r.data;
  if (ehNomeDaCasa(d.nome) && !s.perfil.voz) return falha(NOME_RESERVADO, "nome");
  if (!semHora && !d.hora) return falha("Informe a hora ou toque em “Não sei a hora”.", "hora");
  if (d.data > new Date().toISOString().slice(0, 10) || d.data < "1900-01-01") return falha("Confira a data de nascimento.", "data");

  let mapa: Mapa;
  try {
    mapa = calcularMapa({ data: d.data, hora: d.hora, lat: d.lat, lon: d.lon, fusoIana: d.fuso });
  } catch {
    return falha("Não consegui calcular o mapa com esses dados. Confira data, hora e cidade.", "data");
  }
  const dados: DadosMapa = { ...mapa, ascSigno: mapa.asc === null ? null : signoDe(mapa.asc).signo };

  const { supabase, user, perfil } = s;
  const b = await supabase.from("birth_data").upsert({
    user_id: user.id, data: d.data, hora: d.hora, cidade: d.cidade, lat: d.lat, lon: d.lon, fuso_iana: d.fuso, atualizado_em: new Date().toISOString(),
  });
  const c = await supabase.from("charts").upsert({ user_id: user.id, dados, versao: 1, calculado_em: new Date().toISOString() });
  if (b.error || c.error) return falha("Não consegui guardar o seu nascimento. Tente de novo.", "cidade");

  const proxima = perfil.rito_etapa === "nascimento" ? "perguntas" : perfil.rito_etapa;
  await supabase.from("profiles").update({ nome_exibicao: d.nome, rito_etapa: proxima }).eq("id", user.id);

  redirect(perfil.rito_etapa === "completo" ? "/selo" : "/rito/perguntas");
}

/**
 * Última etapa do rito: as respostas dão o capítulo. `assinatura` é a das perguntas que a pessoa viu; se o admin as mudou
 * nesse meio-tempo, `mudaram` pede que responda às novas (respostas antigas dariam um capítulo sem sentido).
 */
export async function salvarRespostas(respostas: number[], assinatura: string): Promise<EstadoForm & { mudaram?: boolean }> {
  const s = await obterSessao();
  if (!s) redirect("/");
  if (s.perfil.rito_etapa !== "perguntas") redirect(destinoPorEtapa(s.perfil.rito_etapa));
  const perguntas = await lerPerguntas();
  if (assinatura !== assinaturaDasPerguntas(perguntas)) return { mudaram: true, erro: "As perguntas mudaram agora há pouco. Responda às novas." };
  if (!Array.isArray(respostas) || respostas.length !== perguntas.length || respostas.some((r, i) => !Number.isInteger(r) || !perguntas[i]!.opcoes[r])) {
    return { erro: "Responda a todas as perguntas." };
  }
  const { data: chart } = await s.supabase.from("charts").select("dados").eq("user_id", s.user.id).single<{ dados: Mapa }>();
  if (!chart) redirect("/rito/nascimento");

  const capitulo = pontuarCapitulo(respostas, chart.dados, perguntas);
  const { error } = await s.supabase
    .from("profiles")
    .update({ capitulo, respostas_desperto: respostas, rito_etapa: "completo" })
    .eq("id", s.user.id);
  if (error) return { erro: "Não consegui guardar as respostas. Tente de novo." };
  await lembrarDaFrase(s.user.id, s.perfil.codinome);
  redirect("/rito/selo");
}

/** Quem sair antes de guardar a frase encontra este aviso no sino; anotá-la o marca como lido. Falhar não trava o rito. */
async function lembrarDaFrase(id: string, codinome: string | null) {
  if (!codinome) return;
  const admin = criarClienteAdmin();
  const { data } = await admin.from("recuperacao_frases").select("user_id").eq("user_id", id).maybeSingle();
  if (data) return;
  const { error } = await admin.from("notificacoes").insert({
    user_id: id,
    tipo: "conta",
    titulo: "Guarde uma frase de recuperação",
    corpo: "Ela devolve o seu acesso se você esquecer a senha. Gere e anote em lugar seguro.",
    href: AVISO_FRASE,
    dia: DateTime.now().setZone("America/Sao_Paulo").toISODate()!,
  });
  if (error && error.code !== "23505") console.error("[rito] aviso da frase", error.code);
}
