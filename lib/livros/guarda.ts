import "server-only";
import { copyFile, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ehId, pastaDono, pastaEscola } from "@/lib/midia/disco";
import { apagarAudios } from "@/lib/voz/guardado";
import { obraDoLivro, type LivroBruto } from "./tipos";

/** De quem é o livro: de uma pessoa, ou da Escola (null). */
export type Dono = string | null;

/** O texto de cada livro mora no servidor da Escola, na pasta do dono: <dono>/livros/<id>.json. O da pessoa sai junto com a conta. */
const arquivo = (dono: Dono, id: string) => {
  if (!ehId(id)) throw new Error("id inválido");
  return path.join(dono === null ? pastaEscola() : pastaDono(dono), "livros", `${id}.json`);
};

export async function guardarLivro(dono: Dono, id: string, livro: LivroBruto) {
  const a = arquivo(dono, id);
  await mkdir(path.dirname(a), { recursive: true });
  await writeFile(`${a}.parte`, JSON.stringify(livro.capitulos));
  await rename(`${a}.parte`, a);
}
export const lerLivro = async (dono: Dono, id: string) => JSON.parse(await readFile(arquivo(dono, id), "utf8")) as LivroBruto["capitulos"];
/** Copia o texto para a Escola. O original sai depois (`tirarTexto`), quando o banco já diz que o livro é da Escola. */
export async function copiarParaEscola(dono: string, id: string) {
  const para = arquivo(null, id);
  await mkdir(path.dirname(para), { recursive: true });
  await copyFile(arquivo(dono, id), `${para}.parte`);
  await rename(`${para}.parte`, para);
}
export const tirarTexto = (dono: Dono, id: string) => rm(arquivo(dono, id), { force: true });
export async function apagarArquivosDoLivro(dono: Dono, id: string) {
  await tirarTexto(dono, id);
  await apagarAudios(obraDoLivro(id));
}
