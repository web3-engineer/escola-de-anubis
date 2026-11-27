import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLICAS = ["/", "/rito", "/rito/convite", "/rito/credencial", "/rito/entrar", "/offline", "/sw-desligar"];

/** Renova a sessão do Supabase e manda quem não está logado de volta ao Portal. */
export async function proxy(request: NextRequest) {
  if (process.env.NODE_ENV === "development" && ["/dev/taro", "/dev/estudos"].includes(request.nextUrl.pathname)) return NextResponse.next();
  if (request.nextUrl.pathname === "/api/versao") return NextResponse.next();
  let resposta = NextResponse.next({ request });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (lista) => {
        for (const { name, value } of lista) request.cookies.set(name, value);
        resposta = NextResponse.next({ request });
        for (const { name, value, options } of lista) resposta.cookies.set(name, value, options);
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const logado = Boolean(data?.claims?.sub);
  const caminho = request.nextUrl.pathname;
  // /api/cron/* é chamado pelo agendador, sem sessão: cada rota confere o próprio CRON_SECRET.
  const publica = PUBLICAS.includes(caminho) || caminho.startsWith("/api/cron/");

  if (!logado && !publica) {
    const url = request.nextUrl.clone();
    url.pathname = caminho.startsWith("/api/") ? caminho : "/";
    if (caminho.startsWith("/api/")) return NextResponse.json({ erro: "Entre na Escola para continuar." }, { status: 401 });
    return NextResponse.redirect(url);
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|arte/|icones/|sw.js|manifest.webmanifest|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|woff2?)$).*)"],
};
