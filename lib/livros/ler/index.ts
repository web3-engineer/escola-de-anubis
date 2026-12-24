import { arrumarLivro } from "../arrumar";
import { FalhaLivro, type LivroBruto } from "../tipos";

const MAX_ARQUIVO = 150 * 1024 * 1024;

/** "O_Livro-dos.Mortos (1).pdf" → "O Livro dos Mortos". */
export const tituloDoNome = (nome: string) => nome.replace(/\.[a-z0-9]{2,5}$/i, "").replace(/\(\d+\)\s*$/, "").replace(/[_.]+/g, " ").replace(/\s*-\s*|-/g, (h) => (h.trim() === h ? " " : " - ")).replace(/\s+/g, " ").trim();
/** Alguns programas deixam no PDF um título que não diz nada. */
const semValor = (t: string) => !t.trim() || /^(untitled|sem t[ií]tulo|unknown|documento?\d*|microsoft word|livro sem t[ií]tulo)/i.test(t.trim()) || /\.(docx?|pdf|indd|qxd|rtf)$/i.test(t.trim());

/** Lê o livro no próprio aparelho. O arquivo não sai daqui: só o texto vai para a Biblioteca. */
export async function lerArquivo(arquivo: { name: string; size: number; arrayBuffer: () => Promise<ArrayBuffer> }, aoAndar: (parte: number) => void = () => {}): Promise<LivroBruto> {
  if (!arquivo.size) throw new FalhaLivro("Este arquivo está vazio.");
  if (arquivo.size > MAX_ARQUIVO) throw new FalhaLivro("O arquivo passa de 150 MB.");
  const dados = new Uint8Array(await arquivo.arrayBuffer());
  const comeco = String.fromCharCode(...dados.slice(0, 1024));
  const fim = arquivo.name.toLowerCase().split(".").pop() ?? "";
  let bruto: LivroBruto;
  if (comeco.includes("%PDF-")) bruto = await (await import("./pdf")).lerPdf(dados, aoAndar);
  else if (comeco.startsWith("PK")) {
    if (fim === "docx") bruto = (await import("./docx")).lerDocx(dados);
    else bruto = (await import("./epub")).lerEpub(dados);
  } else if (/BOOKMOBI|TPZ/.test(comeco) || ["mobi", "azw", "azw3", "kfx"].includes(fim)) throw new FalhaLivro("Livro do Kindle não abre aqui. Procure a versão em EPUB ou PDF.");
  else if (comeco.includes("\u0000\u0000\u0000") || ["doc", "rtf", "odt"].includes(fim)) throw new FalhaLivro("Este formato não abre aqui. Use EPUB, PDF, Word (.docx) ou texto (.txt).");
  else bruto = (await import("./txt")).lerTxt(dados);
  const livro = arrumarLivro(bruto);
  return semValor(livro.titulo) ? { ...livro, titulo: tituloDoNome(arquivo.name) || livro.titulo } : livro;
}
