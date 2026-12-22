import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import { exigirMembro } from "@/lib/sessao";
import type { TipoPix } from "./pix";
import { credenciaisShopee } from "./shopee";
import { VERSAO_TERMOS } from "./termos";

export type EstadoPrograma = { aberto: boolean; porcentagem: number; minimoCentavos: number; conexaoOk: boolean; credenciais: boolean };

export type MeuAfiliado = {
  id: string;
  codigo: string;
  nomeCompleto: string | null;
  cpf: string | null;
  pixTipo: TipoPix | null;
  pixChave: string | null;
  termosVersao: number;
  ativo: boolean;
  suspenso: boolean;
  entrouEm: string;
  liberado: number;
  aConfirmar: number;
};

type LinhaEstado = { aberto: boolean; porcentagem: number; minimo_centavos: number; conexao_ok: boolean };
type LinhaAfiliado = {
  id: string; codigo: string; nome_completo: string | null; cpf: string | null; pix_tipo: TipoPix | null; pix_chave: string | null;
  termos_versao: number; ativo: boolean; suspenso: boolean; entrou_em: string;
};

/** O programa só está aberto de fato com o banco aberto e as credenciais da Shopee presentes. */
export async function lerEstadoPrograma(sb: SupabaseClient, env: Record<string, string | undefined> = process.env): Promise<EstadoPrograma> {
  const { data, error } = await sb.rpc("afiliados_estado");
  if (error) throw error;
  const l = ((data ?? []) as LinhaEstado[])[0];
  const credenciais = credenciaisShopee(env) !== null;
  return {
    aberto: Boolean(l?.aberto) && credenciais,
    porcentagem: l?.porcentagem ?? 50,
    minimoCentavos: l?.minimo_centavos ?? 5000,
    conexaoOk: Boolean(l?.conexao_ok),
    credenciais,
  };
}

export async function lerMeuAfiliado(sb: SupabaseClient): Promise<MeuAfiliado | null> {
  const [cadastro, saldo] = await Promise.all([sb.rpc("meu_afiliado"), sb.rpc("meu_saldo")]);
  if (cadastro.error) throw cadastro.error;
  if (saldo.error) throw saldo.error;
  const a = ((cadastro.data ?? []) as LinhaAfiliado[])[0];
  if (!a) return null;
  const s = ((saldo.data ?? []) as { liberado: number; a_confirmar: number }[])[0];
  return {
    id: a.id,
    codigo: a.codigo,
    nomeCompleto: a.nome_completo,
    cpf: a.cpf,
    pixTipo: a.pix_tipo,
    pixChave: a.pix_chave,
    termosVersao: a.termos_versao,
    ativo: a.ativo,
    suspenso: a.suspenso,
    entrouEm: a.entrou_em,
    liberado: Number(s?.liberado ?? 0),
    aConfirmar: Number(s?.a_confirmar ?? 0),
  };
}

/** Aberto para todos; fechado, só para quem já é afiliado e para a prévia dos administradores. */
export function podeVerPrograma(e: EstadoPrograma, a: MeuAfiliado | null, papel: "membro" | "admin"): boolean {
  return e.aberto || a !== null || papel === "admin";
}

export function podeGerarLinks(e: EstadoPrograma, a: MeuAfiliado | null, suspensoPerfil: boolean): boolean {
  return e.aberto && a !== null && a.ativo && !a.suspenso && !suspensoPerfil && a.termosVersao >= VERSAO_TERMOS;
}

/** A aba aparece na barra para quem pode ver o programa. Falha de leitura esconde a aba, sem derrubar a página. */
export async function abaAfiliadosVisivel(sb: SupabaseClient, papel: "membro" | "admin"): Promise<boolean> {
  if (papel === "admin") return true;
  try {
    const [estado, cadastro] = await Promise.all([lerEstadoPrograma(sb), sb.from("afiliados").select("id", { count: "exact", head: true })]);
    return podeVerPrograma(estado, (cadastro.count ?? 0) > 0 ? ({} as MeuAfiliado) : null, papel);
  } catch {
    return false;
  }
}

/** Toda página de /afiliados começa aqui: membro com acesso ao programa, ou 404. */
export async function exigirPrograma() {
  const s = await exigirMembro();
  const [estado, afiliado] = await Promise.all([lerEstadoPrograma(s.supabase), lerMeuAfiliado(s.supabase)]);
  if (!podeVerPrograma(estado, afiliado, s.perfil.papel)) notFound();
  return { s, estado, afiliado };
}
