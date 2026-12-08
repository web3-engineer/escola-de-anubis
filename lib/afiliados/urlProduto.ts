const HOST_PRODUTO = /^(www\.)?shopee\.com\.br$/;
const HOST_SHOPEE = /^([a-z0-9-]+\.)*shopee\.com\.br$/;

/** Endereço do produto na forma que a Shopee aceita para gerar link: https://shopee.com.br/product/<loja>/<item>. */
export function urlCanonica(url: string): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !HOST_PRODUTO.test(u.hostname)) return null;
  const m = /\/product\/(\d+)\/(\d+)/.exec(u.pathname) ?? /-i\.(\d+)\.(\d+)(?:$|[/?])/.exec(u.pathname);
  return m ? `https://shopee.com.br/product/${m[1]}/${m[2]}` : null;
}

/** Segue o link curto da Loja (até 5 saltos, só dentro da Shopee) até o produto. Falha → null. */
export async function resolverUrlProduto(link: string, f: typeof fetch = fetch): Promise<string | null> {
  const direta = urlCanonica(link);
  if (direta) return direta;
  let atual = link;
  for (let salto = 0; salto < 5; salto++) {
    let u: URL;
    try {
      u = new URL(atual);
    } catch {
      return null;
    }
    if (u.protocol !== "https:" || !HOST_SHOPEE.test(u.hostname)) return null;
    let r: Response;
    try {
      r = await f(atual, { redirect: "manual", signal: AbortSignal.timeout(5000) });
    } catch {
      return null;
    }
    const destino = r.headers.get("location");
    if (r.status < 300 || r.status >= 400 || !destino) return null;
    atual = new URL(destino, atual).toString();
    const canonica = urlCanonica(atual);
    if (canonica) return canonica;
  }
  return null;
}
