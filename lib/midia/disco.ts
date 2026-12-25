import "server-only";
import { mkdir, readdir, rename, rm, stat, statfs, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Os vídeos e áudios moram no servidor da Escola: MIDIAS_DIR/<dono>/<id>/{bruto,video.mp4,capa.jpg,audio.m4a}.
 * MIDIAS_DIR/fila/<id> é o recado de "falta preparar" para o processo que converte (jobs/midias.ts).
 */
const RAIZ = () => process.env.MIDIAS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".midias");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const ehId = (t: string) => UUID.test(t);
const conferir = (t: string) => { if (!ehId(t)) throw new Error("id inválido"); return t; };

export const ARQUIVOS = { "video.mp4": "video/mp4", "audio.m4a": "audio/mp4", "capa.jpg": "image/jpeg" } as const;
export type Arquivo = keyof typeof ARQUIVOS;
export const ehArquivo = (t: string): t is Arquivo => Object.hasOwn(ARQUIVOS, t);

export const pastaDono = (dono: string) => path.join(RAIZ(), conferir(dono));
/** O texto dos livros que são da Escola, e não de uma pessoa. */
export const pastaEscola = () => path.join(RAIZ(), "escola");
export const pastaMidia = (dono: string, id: string) => path.join(pastaDono(dono), conferir(id));
export const bruto = (dono: string, id: string) => path.join(pastaMidia(dono, id), "bruto");
/** Onde o gravador das lives (LiveKit Egress) deixa os arquivos: <live>.mp4. */
export const pastaGravacoes = () => path.join(RAIZ(), "gravacoes");
export const gravacao = (live: string) => path.join(pastaGravacoes(), `${conferir(live)}.mp4`);
const pastaFila = () => path.join(RAIZ(), "fila");

export async function criarPasta(dono: string, id: string) {
  await mkdir(pastaMidia(dono, id), { recursive: true });
  await writeFile(bruto(dono, id), "");
}
/** A mídia muda de dono: a pasta vai junto, no mesmo disco. */
export async function moverMidia(de: string, para: string, id: string) {
  await mkdir(pastaDono(para), { recursive: true });
  await rename(pastaMidia(de, id), pastaMidia(para, id));
}
export const tamanhoDe = async (arquivo: string) => (await stat(arquivo).catch(() => null))?.size ?? null;
export const apagarMidia = (dono: string, id: string) => rm(pastaMidia(dono, id), { recursive: true, force: true });
export const apagarDono = (dono: string) => rm(pastaDono(dono), { recursive: true, force: true });

/** Os outros sites do servidor dividem este disco: abaixo da folga, a Escola para de receber. */
const FOLGA = (process.env.NODE_ENV === "production" ? 8 : 1) * 1024 ** 3;
export async function cabe(bytes: number): Promise<boolean> {
  await mkdir(RAIZ(), { recursive: true });
  const d = await statfs(RAIZ());
  return d.bavail * d.bsize - bytes * 2 > FOLGA;
}

export async function enfileirar(id: string) {
  await mkdir(pastaFila(), { recursive: true });
  await writeFile(path.join(pastaFila(), conferir(id)), "");
}
export const tirarDaFila = (id: string) => rm(path.join(pastaFila(), conferir(id)), { force: true });
export async function lerFila(): Promise<string[]> {
  const nomes = (await readdir(pastaFila()).catch(() => [] as string[])).filter(ehId);
  const datas = await Promise.all(nomes.map(async (n) => ({ n, em: (await stat(path.join(pastaFila(), n)).catch(() => null))?.mtimeMs ?? 0 })));
  return datas.sort((a, b) => a.em - b.em).map((d) => d.n);
}

/** Tudo o que há no disco, para a faxina comparar com o banco. */
export async function listarDisco(): Promise<{ dono: string; id: string; em: number }[]> {
  const donos = (await readdir(RAIZ()).catch(() => [] as string[])).filter(ehId);
  const saida: { dono: string; id: string; em: number }[] = [];
  for (const dono of donos) {
    for (const id of (await readdir(pastaDono(dono)).catch(() => [] as string[])).filter(ehId)) {
      const em = (await stat(pastaMidia(dono, id)).catch(() => null))?.mtimeMs;
      if (em !== undefined) saida.push({ dono, id, em });
    }
  }
  return saida;
}
