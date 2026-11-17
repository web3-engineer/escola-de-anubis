import { cookies } from "next/headers";
import { NextResponse, type NextRequest } from "next/server";
import { promoverSeDono } from "@/lib/admin/bootstrap";
import { destinoPorEtapa, type EtapaRito } from "@/lib/rito/destino";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Volta do Google ou do link mágico: abre a sessão, consome o convite guardado e manda para a etapa certa. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const code = url.searchParams.get("code");
  const voltar = (caminho: string) => NextResponse.redirect(new URL(caminho, url.origin));
  if (!code) return voltar("/rito/entrar?erro=link");

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return voltar("/rito/entrar?erro=link");

  await promoverSeDono(data.user.id, data.user.email);

  const loja = await cookies();
  const convite = loja.get("anubis_convite")?.value;
  if (convite) {
    await supabase.rpc("usar_convite", { codigo: convite });
    loja.delete("anubis_convite");
  }

  const { data: perfil } = await supabase.from("profiles").select("rito_etapa").eq("id", data.user.id).single<{ rito_etapa: EtapaRito }>();
  return voltar(destinoPorEtapa(perfil?.rito_etapa));
}
