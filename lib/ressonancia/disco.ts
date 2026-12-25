import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import type { Coluna } from "./sinal";
import type { Medida, Quadro, Ressonancia } from "./tipos";

/**
 * O que o serviço `ressonancia` escreve e o site lê: MIDIAS_DIR/ressonancia/{agora.json, quadro.json, medidas/<hora>.json, medidas/<hora>-colunas.json, faixas/<id>.m4a}.
 * `ouvindo` é o recado do site para o serviço: há alguém na página, leia os raios mais depressa.
 */
const RAIZ = () => path.join(process.env.MIDIAS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".midias"), "ressonancia");
const AGORA = () => path.join(RAIZ(), "agora.json");
const QUADRO = () => path.join(RAIZ(), "quadro.json");
const OUVINDO = () => path.join(RAIZ(), "ouvindo");
const pastaMedidas = () => path.join(RAIZ(), "medidas");
const pastaFaixas = () => path.join(RAIZ(), "faixas");
const nomeDaHora = (hora: string) => `${hora.slice(0, 13).replace(/\D/g, "")}.json`;
/** Cada música tem cinco cópias, da normal à mais baixa: o iPhone só muda de volume trocando de arquivo (ver volume.ts). */
const COPIAS = ["", "-meia", "-baixo", "-leve", "-fundo"];
export const arquivoFaixa = (id: number, degrau = 0) => path.join(pastaFaixas(), `${id}${COPIAS[degrau] ?? ""}.m4a`);

export async function prepararPastas() {
  await mkdir(pastaMedidas(), { recursive: true });
  await mkdir(pastaFaixas(), { recursive: true });
}

/** Troca o arquivo de uma vez: quem lê nunca o pega pela metade. */
async function gravar(arquivo: string, dados: unknown) {
  await writeFile(`${arquivo}.parte`, JSON.stringify(dados));
  await rename(`${arquivo}.parte`, arquivo);
}
const ler = async <T>(arquivo: string): Promise<T | null> => {
  try {
    return JSON.parse(await readFile(arquivo, "utf8")) as T;
  } catch {
    return null;
  }
};

export const gravarAgora = (r: Ressonancia) => gravar(AGORA(), r);
export const lerAgora = () => ler<Ressonancia>(AGORA());
export const gravarMedida = (m: Medida) => gravar(path.join(pastaMedidas(), nomeDaHora(m.hora)), m);
export const lerMedida = (hora: string) => ler<Medida>(path.join(pastaMedidas(), nomeDaHora(hora)));
const daHora = (hora: string) => path.join(pastaMedidas(), nomeDaHora(hora).replace(".json", "-colunas.json"));
export const gravarColunas = (hora: string, c: Coluna[]) => gravar(daHora(hora), c);
export const lerColunas = (hora: string) => ler<Coluna[]>(daHora(hora));
export const gravarQuadro = (q: Quadro) => gravar(QUADRO(), q);
export const lerQuadro = () => ler<Quadro>(QUADRO());

export async function avisarOuvinte() {
  await utimes(OUVINDO(), new Date(), new Date()).catch(() => writeFile(OUVINDO(), "").catch(() => {}));
}
export const ultimoOuvinte = async () => (await stat(OUVINDO()).catch(() => null))?.mtimeMs ?? 0;

/** Tira as faixas que já saíram da lista (com folga para quem ainda as ouve) e as medidas de mais de dois dias. */
export async function faxinaRessonancia(ficam: number[], agora = Date.now()) {
  const menor = Math.min(...ficam) - 6;
  for (const n of await readdir(pastaFaixas()).catch(() => [] as string[])) if (ficam.length && !(parseInt(n) >= menor)) await rm(path.join(pastaFaixas(), n), { force: true });
  for (const n of await readdir(pastaMedidas()).catch(() => [] as string[])) {
    const em = (await stat(path.join(pastaMedidas(), n)).catch(() => null))?.mtimeMs ?? agora;
    if (agora - em > 2 * 86400_000) await rm(path.join(pastaMedidas(), n), { force: true });
  }
}
