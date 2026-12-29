import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { lerTexto, listarObras } from "@/lib/biblioteca/carregar";
import { guardarLivro } from "@/lib/livros/guarda";
import { lerAudio } from "@/lib/voz/guardado";
import { chaveVoz } from "@/lib/voz/chave";
import { textoParaFala } from "@/lib/voz/texto";
import { livrosDaEscola, vozDaMadrugada } from "./voz-madrugada";

const ESCOLA = "11111111-1111-4111-8111-111111111111";
const PESSOAL = "22222222-2222-4222-8222-222222222222";
const DONO = "33333333-3333-4333-8333-333333333333";
const LINHAS = [{ id: ESCOLA, idioma: "pt", user_id: null }, { id: PESSOAL, idioma: "pt", user_id: DONO }];
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({
    from: () => ({ select: () => ({ is: (coluna: "user_id", valor: null) => ({ order: async () => ({ data: LINHAS.filter((l) => l[coluna] === valor), error: null }) }) }) }),
  }),
}));

/** Meio segundo de silêncio, como o motor manda. */
function wav() {
  const b = Buffer.alloc(44 + 96_000);
  b.write("RIFF", 0, "latin1"); b.writeUInt32LE(b.length - 8, 4); b.write("WAVEfmt ", 8, "latin1");
  b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22); b.writeUInt32LE(48000, 24); b.writeUInt32LE(192000, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34);
  b.write("data", 36, "latin1"); b.writeUInt32LE(96_000, 40);
  return b.toString("base64");
}

let raiz = "";
beforeEach(async () => {
  raiz = await mkdtemp(path.join(os.tmpdir(), "madrugada-"));
  vi.stubEnv("MIDIAS_DIR", raiz);
  vi.stubEnv("VOZ_URL", "http://voz.test");
  vi.spyOn(console, "info").mockImplementation(() => {});
});
afterEach(async () => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  await rm(raiz, { recursive: true, force: true });
});
const motor = () => {
  const audio_base64 = wav();
  const f = vi.fn(async () => Response.json({ audio_base64, voice: "duat" }));
  vi.stubGlobal("fetch", f);
  return f;
};

it("grava no disco, com o nome que o leitor procura, na voz do Anúbis", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T04:00:00Z") });
  const falas = motor();
  // Uns poucos trechos bastam, e não a noite inteira.
  await vozDaMadrugada(() => falas.mock.calls.length >= 12);

  const primeira = listarObras()[0]!.obra;
  const s = lerTexto(primeira)!.capitulos[0]!.secoes.find((x) => /\p{L}/u.test(textoParaFala(x.traducao)))!;
  expect(await lerAudio(chaveVoz(primeira, s.ancora, textoParaFala(s.traducao), "duat"))).not.toBeNull();
  const ditos = (falas.mock.calls as unknown as [string, { body: string }][]).map(([, i]) => JSON.parse(i.body) as { text: string; voice: string });
  expect(new Set(ditos.map((d) => d.voice))).toEqual(new Set(["duat"]));
});
it("o livro que o ADM pôs para todos entra; o livro de uma pessoa, nunca", async () => {
  await guardarLivro(DONO, PESSOAL, { titulo: "P", autor: "", idioma: "pt", capitulos: [{ titulo: "Um", paragrafos: ["Isto é só da pessoa."] }] });
  await guardarLivro(null, ESCOLA, { titulo: "E", autor: "", idioma: "pt", capitulos: [{ titulo: "Um", paragrafos: ["O começo do livro da Escola."] }] });
  const livros = await livrosDaEscola();
  expect(livros.find((l) => l.obra === `meu-${ESCOLA}`)?.capitulos).toEqual([[{ ancora: "p1-1", texto: "O começo do livro da Escola." }]]);
  expect(livros.map((l) => l.obra)).not.toContain(`meu-${PESSOAL}`);
  expect(livros).toHaveLength(listarObras().length + 1);
});
it("de dia, ou sem o motor de voz, não faz nada", async () => {
  const falas = motor();
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-12-30T15:00:00Z") });
  await vozDaMadrugada(() => false);
  vi.setSystemTime(new Date("2026-12-30T04:00:00Z"));
  vi.stubEnv("VOZ_URL", "");
  await vozDaMadrugada(() => false);
  expect(falas).not.toHaveBeenCalled();
});
