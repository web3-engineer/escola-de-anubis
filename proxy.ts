import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GUIA_VISTO, LIVRO_ESPERANDO } from "@/lib/guia";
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
    const desvio = NextResponse.redirect(url);
    if (caminho === "/templo/escuta") desvio.cookies.set("escuta-esperando", "1", { httpOnly: true, sameSite: "lax", path: "/", maxAge: 3600, secure: request.nextUrl.protocol === "https:" });
    return desvio;
  }
  // A primeira visita ao Templo passa pela página de boas-vindas. Quem marca a visita é a própria página, ao aparecer
  // (MarcarGuia): daqui não dá para saber se o pedido é a pessoa ou a busca antecipada do menu, porque o Next esconde isso do proxy.
  if (logado && caminho === "/templo" && request.method === "GET") {
    if (request.cookies.get("escuta-esperando")?.value === "1") {
      const url = request.nextUrl.clone();
      url.pathname = "/templo/escuta";
      const desvio = NextResponse.redirect(url);
      for (const c of resposta.cookies.getAll()) desvio.cookies.set(c);
      desvio.cookies.delete("escuta-esperando");
      return desvio;
    }
    // Quem chegou pelo link de um livro volta primeiro para ele; as boas-vindas ficam para a visita seguinte.
    const livro = request.cookies.get(LIVRO_ESPERANDO)?.value;
    const volta = livro && /^[a-z0-9-]+$/.test(livro) ? `/biblioteca/textos/${livro}` : null;
    if (volta || !request.cookies.has(GUIA_VISTO)) {
      const url = request.nextUrl.clone();
      url.pathname = volta ?? "/inicio";
      const desvio = NextResponse.redirect(url);
      for (const c of resposta.cookies.getAll()) desvio.cookies.set(c);
      if (volta) desvio.cookies.delete(LIVRO_ESPERANDO);
      return desvio;
    }
  }
  return resposta;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|arte/|icones/|som/|vozes/|midia/|jogos/|sw.js|manifest.webmanifest|favicon.ico|.*\\.(?:png|jpg|jpeg|webp|svg|woff2?)$).*)"],
};
