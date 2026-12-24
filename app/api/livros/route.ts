import { revalidatePath } from "next/cache";
import { z } from "zod";
import { livroDoAcervo } from "@/lib/acervo/indice";
import { arrumarLivro, contarPalavras } from "@/lib/livros/arrumar";
import { guardarLivro } from "@/lib/livros/guarda";
import { FalhaLivro, MAX_CAPITULOS, MAX_LIVROS, obraDoLivro, type LivroBruto } from "@/lib/livros/tipos";
import { cabe } from "@/lib/midia/disco";
import { membroDaApi, NEGADO } from "@/lib/midia/sessao";
import { criarClienteAdmin } from "@/lib/supabase/admin";

/** O proxy do servidor aceita até 10 MB por pedido. */
const MAX_CORPO = 9_500_000;
const Pedido = z.object({
  titulo: z.string().max(1000),
  autor: z.string().max(1000),
  idioma: z.string().max(40),
  capitulos: z.array(z.object({ titulo: z.string().max(4000), paragrafos: z.array(z.string()) })).min(1).max(MAX_CAPITULOS),
  acervo: z.string().regex(/^\d{1,7}$/).nullable(),
});
const erro = (status: number, texto: string) => Response.json({ erro: texto }, { status });

/** Recebe o texto de um livro já lido no aparelho e o põe na estante da pessoa. */
export async function POST(req: Request) {
  const s = await membroDaApi();
  if (!s) return NEGADO();
  const grande = "Este livro é grande demais. Divida em volumes e envie cada um.";
  if (Number(req.headers.get("content-length") ?? 0) > MAX_CORPO) return erro(413, grande);
  const corpo = await req.arrayBuffer();
  if (corpo.byteLength > MAX_CORPO) return erro(413, grande);
  let p;
  try {
    p = Pedido.safeParse(JSON.parse(new TextDecoder().decode(corpo)));
  } catch {
    return erro(400, "O livro chegou incompleto. Tente de novo.");
  }
  if (!p.success) return erro(400, "O livro chegou incompleto. Tente de novo.");
  let livro: LivroBruto;
  try {
    livro = arrumarLivro(p.data);
  } catch (e) {
    return erro(422, e instanceof FalhaLivro ? e.message : "Não consegui ler este livro.");
  }
  // Só diz que veio do acervo o que está no acervo.
  const doAcervo = p.data.acervo ? await livroDoAcervo(p.data.acervo) : null;
  const admin = criarClienteAdmin();
  const { data: atuais, error: e1 } = await admin.from("livros_pessoais").select("id, origem_id").eq("user_id", s.user.id);
  if (e1) return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  const repetido = doAcervo && atuais.find((l) => l.origem_id === doAcervo.id);
  if (repetido) return Response.json({ obra: obraDoLivro(repetido.id as string) });
  if (atuais.length >= MAX_LIVROS) return erro(409, `Sua estante já tem ${MAX_LIVROS} livros. Tire algum para abrir lugar.`);
  if (!(await cabe(corpo.byteLength))) {
    console.error("Disco quase cheio: livro recusado.");
    return erro(507, "A Escola está sem espaço para novos livros agora.");
  }
  const linha = { user_id: s.user.id, titulo: livro.titulo, autor: livro.autor, idioma: livro.idioma, origem: doAcervo ? "acervo" : "arquivo", origem_id: doAcervo?.id ?? null, sumario: livro.capitulos.map((c) => c.titulo), palavras: contarPalavras(livro) };
  const { data, error } = await admin.from("livros_pessoais").insert(linha).select("id").single<{ id: string }>();
  if (error || !data) return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  try {
    await guardarLivro(s.user.id, data.id, livro);
  } catch (e) {
    console.error("Livro:", e instanceof Error ? e.message : "falha");
    await admin.from("livros_pessoais").delete().eq("id", data.id);
    return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  }
  revalidatePath("/biblioteca");
  return Response.json({ obra: obraDoLivro(data.id) }, { status: 201 });
}
