import { revalidatePath } from "next/cache";
import { z } from "zod";
import { livroDoAcervo } from "@/lib/acervo/indice";
import { ehEstante } from "@/lib/biblioteca/estantes";
import { arrumarLivro, contarPalavras } from "@/lib/livros/arrumar";
import { guardarLivro } from "@/lib/livros/guarda";
import { FalhaLivro, MAX_CAPITULOS, MAX_LIVROS, MAX_LIVROS_ESCOLA, obraDoLivro, type LivroBruto } from "@/lib/livros/tipos";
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
  // Só o admin manda: a prateleira da Biblioteca. Com ela, o livro é da Escola e todos leem.
  estante: z.string().refine(ehEstante).nullish(),
});
const erro = (status: number, texto: string) => Response.json({ erro: texto }, { status });

/** Recebe o texto de um livro já lido no aparelho e o põe na estante da pessoa ou, se o admin pedir, na Biblioteca de todos. */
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
  const estante = p.data.estante ?? null;
  if (estante && s.perfil.papel !== "admin") return erro(403, "Só quem cuida da Escola põe livros na Biblioteca de todos.");
  const dono = estante ? null : s.user.id;
  let livro: LivroBruto;
  try {
    livro = arrumarLivro(p.data);
  } catch (e) {
    return erro(422, e instanceof FalhaLivro ? e.message : "Não consegui ler este livro.");
  }
  // Só diz que veio do acervo o que está no acervo.
  const doAcervo = p.data.acervo ? await livroDoAcervo(p.data.acervo) : null;
  const admin = criarClienteAdmin();
  const lista = admin.from("livros_pessoais").select("id, origem_id");
  const { data: atuais, error: e1 } = await (dono ? lista.eq("user_id", dono) : lista.is("user_id", null));
  if (e1) return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  const repetido = doAcervo && atuais.find((l) => l.origem_id === doAcervo.id);
  if (repetido) return Response.json({ obra: obraDoLivro(repetido.id as string) });
  if (atuais.length >= (dono ? MAX_LIVROS : MAX_LIVROS_ESCOLA)) return erro(409, dono ? `Sua estante já tem ${MAX_LIVROS} livros. Tire algum para abrir lugar.` : "A Biblioteca chegou ao limite de livros. Tire algum para abrir lugar.");
  if (!(await cabe(corpo.byteLength))) {
    console.error("Disco quase cheio: livro recusado.");
    return erro(507, "A Escola está sem espaço para novos livros agora.");
  }
  const linha = { user_id: dono, estante, titulo: livro.titulo, autor: livro.autor, idioma: livro.idioma, origem: doAcervo ? "acervo" : "arquivo", origem_id: doAcervo?.id ?? null, sumario: livro.capitulos.map((c) => c.titulo), palavras: contarPalavras(livro) };
  const { data, error } = await admin.from("livros_pessoais").insert(linha).select("id").single<{ id: string }>();
  if (error || !data) return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  try {
    await guardarLivro(dono, data.id, livro);
  } catch (e) {
    console.error("Livro:", e instanceof Error ? e.message : "falha");
    await admin.from("livros_pessoais").delete().eq("id", data.id);
    return erro(503, "Não consegui guardar o livro agora. Tente de novo.");
  }
  revalidatePath("/biblioteca");
  if (!dono) revalidatePath("/admin/livros");
  return Response.json({ obra: obraDoLivro(data.id) }, { status: 201 });
}
