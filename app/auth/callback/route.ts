import { NextResponse, type NextRequest } from "next/server";
import { aposLogin } from "@/lib/rito/aposLogin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/** Volta do Google (fluxo PKCE, mesmo navegador): abre a sessão e manda para a etapa certa. */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const voltar = (caminho: string) => NextResponse.redirect(new URL(caminho, url.origin));
  const code = url.searchParams.get("code");
  if (!code) return voltar("/rito/entrar?erro=link");
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user) return voltar("/rito/entrar?erro=link");
  return voltar(await aposLogin(supabase, data.user));
}
