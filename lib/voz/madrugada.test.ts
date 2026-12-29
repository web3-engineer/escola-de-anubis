import { expect, it, vi } from "vitest";
import { chaveVoz } from "./chave";
import { ehMadrugada, gravarMadrugada, type DepMadrugada, type LivroParaGravar } from "./madrugada";
import type { Motor } from "./motor";

const NOITE = new Date("2026-12-30T04:00:00Z"); // 1h em Brasília
const MANHA = new Date("2026-12-30T09:00:00Z"); // 6h em Brasília
const cap = (...textos: string[]) => textos.map((texto, i) => ({ ancora: `t-${i + 1}`, texto }));
const livro = (obra: string, ...caps: string[][]): LivroParaGravar => ({ obra, idioma: "pt", capitulos: caps.map((c, n) => cap(...c).map((t) => ({ ...t, ancora: `${n + 1}-${t.ancora}` }))) });

function falso(livros: LivroParaGravar[], o: Partial<DepMadrugada> & { falar?: Motor["falar"] } = {}) {
  const disco = new Map<string, Uint8Array>();
  const falar = vi.fn<Motor["falar"]>(o.falar ?? (async () => ({ pcm: new Int16Array(2 * 48000 * 3), taxa: 48000, canais: 2 })));
  const dep: DepMadrugada = {
    livros: async () => livros,
    motores: [{ nome: "teste:", fiel: true, fala: () => true, falar }],
    audios: { tem: async (k) => disco.has(k), guardar: async (k, b) => void disco.set(k, b) },
    ocupado: async () => false,
    temEspaco: async () => true,
    agora: () => NOITE,
    parar: () => false,
    esperar: async () => {},
    ...o,
  };
  return { dep, disco, falar, ditos: () => falar.mock.calls.map((c) => c[0]) };
}

it("a madrugada vai da meia-noite às 6h de Brasília", () => {
  expect(["02:59", "03:00", "08:59", "09:00", "18:00"].map((h) => ehMadrugada(new Date(`2026-12-30T${h}:00Z`)))).toEqual([false, true, true, false, false]);
});
it("grava o começo de todos os livros antes de seguir cada um, na voz do Anúbis", async () => {
  const f = falso([livro("a", ["A um."], ["A dois."]), livro("b", ["B um."], ["B dois."])]);
  expect(await gravarMadrugada(f.dep)).toEqual({ gravados: 4, falhas: 0, acabou: true });
  expect(f.ditos()).toEqual(["A um.", "B um.", "A dois.", "B dois."]);
  expect(new Set(f.falar.mock.calls.map((c) => c[1]))).toEqual(new Set(["duat"]));
  // O mesmo nome que o leitor procura no disco.
  expect(f.disco.has(chaveVoz("a", "1-t-1", "A um.", "duat"))).toBe(true);
});
it("na noite seguinte só grava o que falta; trecho sem fala é pulado", async () => {
  const f = falso([livro("a", ["Um.", "[hieróglifo]", "Dois."])]);
  await gravarMadrugada(f.dep);
  expect(await gravarMadrugada(f.dep)).toEqual({ gravados: 0, falhas: 0, acabou: true });
  expect(f.ditos()).toEqual(["Um.", "Dois."]);
});
it("para quando amanhece, quando o serviço vai sair e quando falta espaço", async () => {
  const l = [livro("a", ["Um.", "Dois.", "Três."])];
  let hora = NOITE;
  const manha = falso(l, { agora: () => hora, falar: async () => { hora = MANHA; return { pcm: new Int16Array(960), taxa: 48000, canais: 2 }; } });
  expect(await gravarMadrugada(manha.dep)).toEqual({ gravados: 1, falhas: 0, acabou: false });
  expect(await gravarMadrugada(falso(l, { parar: () => true }).dep)).toEqual({ gravados: 0, falhas: 0, acabou: false });
  expect(await gravarMadrugada(falso(l, { temEspaco: async () => false }).dep)).toEqual({ gravados: 0, falhas: 0, acabou: false });
});
it("dá a vez a quem está ouvindo, até entre os pedaços de um trecho longo", async () => {
  let ocupado = false;
  const esperar = vi.fn(async () => { ocupado = false; });
  const f = falso([livro("a", ["Uma frase do livro para encher o pedaço. ".repeat(20)])], {
    ocupado: async () => ocupado, esperar,
    falar: async () => { expect(ocupado).toBe(false); ocupado = true; return { pcm: new Int16Array(2 * 48000 * 3), taxa: 48000, canais: 2 }; },
  });
  expect(await gravarMadrugada(f.dep)).toMatchObject({ gravados: 1 });
  expect(f.falar.mock.calls.length).toBeGreaterThan(1);
  expect(esperar).toHaveBeenCalledTimes(f.falar.mock.calls.length - 1);
});
it("um trecho que falha não prende a noite, e não fica nada guardado no lugar dele", async () => {
  const erro = vi.spyOn(console, "error").mockImplementation(() => {});
  const f = falso([livro("a", ["Quebra.", "Vai."])], { falar: async (t) => { if (t === "Quebra.") throw new Error("motor_http_500"); return { pcm: new Int16Array(960), taxa: 48000, canais: 2 }; } });
  expect(await gravarMadrugada(f.dep)).toEqual({ gravados: 1, falhas: 1, acabou: false });
  expect(f.disco.size).toBe(1);
  erro.mockRestore();
});
it("com o motor fora do ar, para depois de algumas falhas seguidas", async () => {
  const erro = vi.spyOn(console, "error").mockImplementation(() => {});
  const f = falso([livro("a", Array.from({ length: 30 }, (_, i) => `Trecho ${i}.`))], { falar: async () => { throw new Error("fetch failed"); } });
  expect(await gravarMadrugada(f.dep)).toEqual({ gravados: 0, falhas: 5, acabou: false });
  erro.mockRestore();
});
