import { NextResponse, type NextRequest } from "next/server";
import { aposLogin } from "@/lib/rito/aposLogin";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Link mágico por token_hash: não depende do navegador que pediu o link (o e-mail pode abrir no Safari ou no app do
 * Gmail). Se o convite tinha ficado no outro navegador, a pessoa cai na etapa do convite e digita de novo.
 */
export async function GET(req: NextRequest) {
  const url = req.nextUrl;
  const voltar = (caminho: string) => NextResponse.redirect(new URL(caminho, url.origin));
  const token_hash = url.searchParams.get("token_hash");
  if (!token_hash) return voltar("/rito/entrar?erro=link");
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.verifyOtp({ type: "email", token_hash });
  if (error || !data.user) return voltar("/rito/entrar?erro=link");
  return voltar(await aposLogin(supabase, data.user));
}
