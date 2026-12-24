import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { livroDoAcervo } from "@/lib/acervo/indice";
import { cabe } from "@/lib/midia/disco";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";

/** Espelho oficial, feito para programas: o site principal do Projeto Gutenberg é só para pessoas. */
const ESPELHO = "https://gutenberg.pglaf.org/cache/epub";
const MAX = 25 * 1024 * 1024;
const PASTA = () => path.join(process.env.MIDIAS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".midias"), "acervo");

async function buscar(id: string): Promise<Buffer | null> {
  for (const nome of [`pg${id}.epub`, `pg${id}-images-3.epub`]) {
    const r = await fetch(`${ESPELHO}/${id}/${nome}`, { signal: AbortSignal.timeout(45_000), headers: { "User-Agent": "biblioteca-escolar/1.0" } });
    if (r.status === 404) continue;
    if (!r.ok) throw new Error(`acervo_http_${r.status}`);
    if (Number(r.headers.get("content-length") ?? 0) > MAX) return null;
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length <= MAX && b.subarray(0, 2).toString("latin1") === "PK") return b;
  }
  return null;
}

/** O EPUB de um livro do acervo livre. Quem lê e arruma é o aparelho da pessoa, como com um arquivo dela. */
export async function GET(_: Request, ctx: RouteContext<"/api/acervo/[id]">) {
  if (!(await membroDaApi())) return NEGADO();
  const { id } = await ctx.params;
  const livro = /^\d{1,7}$/.test(id) ? await livroDoAcervo(id) : null;
  if (!livro) return Response.json({ erro: "Este livro não está no acervo." }, { status: 404 });
  const arquivo = path.join(PASTA(), `${livro.id}.epub`);
  let dados: Buffer | null = await readFile(arquivo).catch(() => null);
  if (!dados) {
    try {
      dados = await buscar(livro.id);
    } catch (e) {
      console.error("[acervo]", e instanceof Error ? e.message : "falha");
      return Response.json({ erro: "O acervo não respondeu agora. Tente de novo em um minuto." }, { status: 503 });
    }
    if (!dados) return Response.json({ erro: "Este livro não tem uma versão que abra aqui." }, { status: 404 });
    // Pedido uma vez, fica: o próximo que quiser não incomoda o espelho.
    if (await cabe(dados.length)) {
      const meio = `${arquivo}.${randomUUID()}.parte`;
      await mkdir(PASTA(), { recursive: true }).then(() => writeFile(meio, dados!)).then(() => rename(meio, arquivo)).catch(() => {});
    }
  }
  return new Response(new Uint8Array(dados), { headers: { "Content-Type": "application/epub+zip", "Cache-Control": "private, max-age=86400" } });
}
