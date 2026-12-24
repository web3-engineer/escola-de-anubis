import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GUIA_VISTO } from "@/lib/guia";
import { rotaPublica } from "@/lib/rotasPublicas";

/** Renova a sessão do Supabase e manda quem não está logado de volta ao Portal. */
export async function proxy(request: NextRequest) {
  if (process.env.NODE_ENV === "development" && ["/dev/taro", "/dev/estudos", "/dev/selo", "/dev/rito", "/dev/arvore"].includes(request.nextUrl.pathname)) return NextResponse.next();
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
  const publica = rotaPublica(caminho);

  if (!logado && !publica) {
    const url = request.nextUrl.clone();
    url.pathname = caminho.startsWith("/api/") ? caminho : "/";
    if (caminho.startsWith("/api/")) return NextResponse.json({ erro: "Entre na Escola para continuar." }, { status: 401 });
    return NextResponse.redirect(url);
  }
  // A primeira visita ao Templo passa pela página de boas-vindas. A busca antecipada do navegador não conta como visita.
  const antecipada = request.headers.has("next-router-prefetch") || request.headers.has("next-router-segment-prefetch");
  if (logado && !antecipada && request.method === "GET") {
    if (caminho === "/templo" && !request.cookies.has(GUIA_VISTO)) {
      const url = request.nextUrl.clone();
      url.pathname = "/inicio";
      const desvio = NextResponse.redirect(url);
      for (const c of resposta.cookies.getAll()) desvio.cookies.set(c);
      return desvio;
    }
    if (caminho === "/inicio") resposta.cookies.set(GUIA_VISTO, "1", { maxAge: 400 * 86400, path: "/", sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|arte/|icones/|som/|vozes/|midia/|sw.js|manifest.webmanifest|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|woff2?)$).*)"],
};
