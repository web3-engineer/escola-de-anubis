import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { abrirNoEspelho } from "@/lib/acervo/espelho";
import { livroDoAcervo } from "@/lib/acervo/indice";
import { cabe } from "@/lib/midia/disco";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";

const PASTA = () => path.join(process.env.MIDIAS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".midias"), "acervo");

/** Pedido uma vez, fica: o próximo que quiser não incomoda o espelho. */
async function guardar(arquivo: string, dados: Buffer) {
  if (!(await cabe(dados.length))) return;
  const meio = `${arquivo}.${randomUUID()}.parte`;
  await mkdir(PASTA(), { recursive: true });
  await writeFile(meio, dados);
  await rename(meio, arquivo);
}
const epub = (corpo: BodyInit, tamanho: number | null) => new Response(corpo, { headers: { "Content-Type": "application/epub+zip", "Cache-Control": "private, max-age=86400", /* O Next tira o Content-Length das respostas. */ ...(tamanho ? { "X-Tamanho": String(tamanho) } : {}) } });

/** O EPUB de um livro do acervo livre. Quem lê e arruma é o aparelho da pessoa, como com um arquivo dela. */
export async function GET(_: Request, ctx: RouteContext<"/api/acervo/[id]">) {
  if (!(await membroDaApi())) return NEGADO();
  const { id } = await ctx.params;
  const livro = /^\d{1,7}$/.test(id) ? await livroDoAcervo(id) : null;
  if (!livro) return Response.json({ erro: "Este livro não está no acervo." }, { status: 404 });
  const arquivo = path.join(PASTA(), `${livro.id}.epub`);
  const dados = await readFile(arquivo).catch(() => null);
  if (dados) return epub(new Uint8Array(dados), dados.length);
  try {
    const vindo = await abrirNoEspelho(livro.id, (inteiro) => guardar(arquivo, inteiro));
    // Vai passando ao aparelho enquanto chega: um livro grande leva mais de um minuto, e o iPhone desiste de quem se cala.
    return vindo ? epub(vindo.fluxo, vindo.tamanho) : Response.json({ erro: "Este livro não tem uma versão que abra aqui." }, { status: 404 });
  } catch (e) {
    console.error("[acervo]", e instanceof Error ? e.message : "falha");
    return Response.json({ erro: "O acervo não respondeu agora. Tente de novo em um minuto." }, { status: 503 });
  }
}
