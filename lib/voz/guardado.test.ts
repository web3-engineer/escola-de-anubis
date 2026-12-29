import { mkdtemp, rm, stat, utimes } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, expect, it } from "vitest";
import { alguemOuvindo, apagarAudios, avisarOuvinte, espacoUsado, guardarAudio, lerAudio, limparAudios, temAudio } from "./guardado";

let raiz = "";
beforeAll(async () => { raiz = process.env.MIDIAS_DIR = await mkdtemp(path.join(os.tmpdir(), "voz-")); });
afterAll(async () => { delete process.env.MIDIAS_DIR; await rm(raiz, { recursive: true, force: true }); });

it("guarda, lê e apaga os áudios de um livro", async () => {
  expect(await lerAudio("livro/I-1-abc.mp3")).toBeNull();
  await guardarAudio("livro/I-1-abc.mp3", new Uint8Array([1, 2]));
  await guardarAudio("outro/I-1-abc.mp3", new Uint8Array([3]));
  expect([...(await lerAudio("livro/I-1-abc.mp3"))!]).toEqual([1, 2]);
  await apagarAudios("livro");
  expect(await lerAudio("livro/I-1-abc.mp3")).toBeNull();
  expect(await lerAudio("outro/I-1-abc.mp3")).not.toBeNull();
});
it("nunca sai da pasta da voz", async () => {
  await expect(lerAudio("../segredo/x.mp3")).rejects.toThrow("inválida");
  await expect(guardarAudio("a/../../x.mp3", new Uint8Array(1))).rejects.toThrow("inválida");
  await expect(apagarAudios("..")).rejects.toThrow("inválida");
});
it("a limpeza tira primeiro o que ninguém ouve há mais tempo", async () => {
  await apagarAudios("outro");
  for (const n of ["a", "b", "c"]) await guardarAudio(`x/${n}.mp3`, new Uint8Array(100));
  await utimes(path.join(raiz, "voz/x/b.mp3"), 1, 1);
  const l = { tetoBytes: 250, alvoBytes: 200, porMinuto: 1, porDia: 1 };
  expect(await limparAudios(l)).toBe(1);
  expect(await lerAudio("x/b.mp3")).toBeNull();
  expect(await limparAudios({ ...l, tetoBytes: 1, alvoBytes: 0 })).toBe(0);
});
it("saber se um áudio existe não o torna recente: a limpeza continua sabendo quem foi ouvido", async () => {
  await guardarAudio("y/a.mp3", new Uint8Array(100));
  const a = path.join(raiz, "voz/y/a.mp3");
  await utimes(a, 5, 5);
  expect(await temAudio("y/a.mp3")).toBe(true);
  expect(await temAudio("y/b.mp3")).toBe(false);
  await new Promise((r) => setTimeout(r, 20));
  expect((await stat(a)).mtimeMs).toBe(5000);
});
it("soma o que está guardado, e o aviso de quem está ouvindo vale por alguns minutos", async () => {
  await apagarAudios("x");
  await apagarAudios("y");
  await guardarAudio("z/a.mp3", new Uint8Array(70));
  await guardarAudio("w/a.mp3", new Uint8Array(30));
  expect(await espacoUsado()).toBe(100);
  expect(await alguemOuvindo()).toBe(false);
  await avisarOuvinte();
  expect(await alguemOuvindo()).toBe(true);
  expect(await alguemOuvindo(Date.now() + 10 * 60_000)).toBe(false);
  expect(await espacoUsado()).toBe(100);
});
