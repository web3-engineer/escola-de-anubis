import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readdir, readFile, rename, rm, stat, utimes, writeFile } from "node:fs/promises";
import path from "node:path";
import { cabe } from "@/lib/midia/disco";
import { escolherDespejo, type LimitesVoz } from "./cota";

/** Os áudios da narração moram no disco do servidor: MIDIAS_DIR/voz/<obra>/<trecho>-<assinatura>.mp3. */
const RAIZ = () => path.join(process.env.MIDIAS_DIR || path.join(/* turbopackIgnore: true */ process.cwd(), ".midias"), "voz");
const PARTE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function arquivo(chave: string) {
  const partes = chave.split("/");
  if (partes.length !== 2 || !partes.every((p) => PARTE.test(p))) throw new Error("chave de voz inválida");
  return path.join(RAIZ(), ...partes);
}

export async function lerAudio(chave: string): Promise<Uint8Array | null> {
  const a = arquivo(chave);
  const mp3 = await readFile(a).catch(() => null);
  // A data do arquivo é a última vez que foi ouvido: a limpeza tira os esquecidos primeiro.
  if (mp3) void utimes(a, new Date(), new Date()).catch(() => {});
  return mp3;
}

/** Guarda por inteiro ou não guarda. Sem espaço, a pessoa ouve do mesmo jeito. */
export async function guardarAudio(chave: string, mp3: Uint8Array): Promise<void> {
  if (!(await cabe(mp3.length))) return;
  const a = arquivo(chave);
  const meio = `${a}.${randomUUID()}.parte`;
  await mkdir(path.dirname(a), { recursive: true });
  await writeFile(meio, mp3);
  await rename(meio, a);
}

export async function apagarAudios(obra: string): Promise<void> {
  if (!PARTE.test(obra)) throw new Error("obra inválida");
  await rm(path.join(RAIZ(), obra), { recursive: true, force: true });
}

let ultima = 0;
/** No máximo a cada dez minutos: tira os áudios esquecidos quando passa do teto. */
export async function limparAudios(l: LimitesVoz, agora = Date.now()): Promise<number> {
  if (agora - ultima < 600_000) return 0;
  ultima = agora;
  const itens: { chave: string; bytes: number; em: number }[] = [];
  for (const obra of (await readdir(RAIZ()).catch(() => [] as string[])).filter((o) => PARTE.test(o)))
    for (const nome of await readdir(path.join(RAIZ(), obra)).catch(() => [] as string[])) {
      const s = await stat(path.join(RAIZ(), obra, nome)).catch(() => null);
      if (s) itens.push({ chave: `${obra}/${nome}`, bytes: s.size, em: s.mtimeMs });
    }
  const apagar = escolherDespejo(itens, l.tetoBytes, l.alvoBytes);
  for (const chave of apagar) await rm(arquivo(chave), { force: true });
  return apagar.length;
}
