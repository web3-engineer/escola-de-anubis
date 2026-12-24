import "server-only";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { ehId, pastaDono } from "@/lib/midia/disco";
import { apagarAudios } from "@/lib/voz/guardado";
import { obraDoLivro, type LivroBruto } from "./tipos";

/** O texto de cada livro da pessoa mora no servidor da Escola, na pasta dela: <dono>/livros/<id>.json. Sai junto com a conta. */
const arquivo = (dono: string, id: string) => {
  if (!ehId(id)) throw new Error("id inválido");
  return path.join(pastaDono(dono), "livros", `${id}.json`);
};

export async function guardarLivro(dono: string, id: string, livro: LivroBruto) {
  const a = arquivo(dono, id);
  await mkdir(path.dirname(a), { recursive: true });
  await writeFile(`${a}.parte`, JSON.stringify(livro.capitulos));
  await rename(`${a}.parte`, a);
}
export const lerLivro = async (dono: string, id: string) => JSON.parse(await readFile(arquivo(dono, id), "utf8")) as LivroBruto["capitulos"];
export async function apagarArquivosDoLivro(dono: string, id: string) {
  await rm(arquivo(dono, id), { force: true });
  await apagarAudios(obraDoLivro(id));
}
