import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarAgendador, proximaRodada, rodarTarefas, umaVezPorDia } from "./agendador";

const MIN = 60_000;

describe("proximaRodada", () => {
  it("alinha aos quartos de hora", () => {
    expect(proximaRodada(new Date("2026-12-21T10:07:30Z"), 15).toISOString()).toBe("2026-12-21T10:15:00.000Z");
  });
  it("exatamente na hora marcada, vai para a seguinte (não roda duas vezes)", () => {
    expect(proximaRodada(new Date("2026-12-21T10:15:00Z"), 15).toISOString()).toBe("2026-12-21T10:30:00.000Z");
  });
  it("vira o dia", () => {
    expect(proximaRodada(new Date("2026-12-21T23:50:00Z"), 15).toISOString()).toBe("2026-12-22T00:00:00.000Z");
  });
});

describe("rodarTarefas", () => {
  beforeEach(() => { vi.spyOn(console, "error").mockImplementation(() => {}); vi.spyOn(console, "info").mockImplementation(() => {}); });
  afterEach(() => { vi.restoreAllMocks(); });

  it("uma tarefa que falha não impede as outras, e volta na lista de falhas", async () => {
    const segunda = vi.fn(async () => {});
    const falhas = await rodarTarefas([{ nome: "ruim", executar: async () => { throw new Error("caiu"); } }, { nome: "boa", executar: segunda }], new Date());
    expect(segunda).toHaveBeenCalledOnce();
    expect(falhas).toEqual(["ruim"]);
  });

  it("registra a mensagem de erros do banco, que não são Error", async () => {
    await rodarTarefas([{ nome: "banco", executar: async () => { throw { message: "tabela sumiu" }; } }], new Date());
    expect(vi.mocked(console.error).mock.calls.flat().join(" ")).toContain("tabela sumiu");
  });
});

describe("umaVezPorDia", () => {
  const em = (h: string) => new Date(`2026-12-${h}:00Z`);

  it("roda na primeira rodada a partir da hora marcada e só de novo no dia seguinte", async () => {
    const executar = vi.fn(async () => {});
    const t = umaVezPorDia(7, executar);
    for (const h of ["22T06:45", "22T07:00", "22T07:15", "22T23:45", "23T00:00", "23T06:45"]) await t(em(h));
    // 06:45 de 22 é a vez de 21 (o processo acabou de subir e não sabe se ela rodou); 07:00 é a de 22.
    expect(executar.mock.calls).toEqual([[em("22T06:45")], [em("22T07:00")]]);
    await t(em("23T07:00"));
    expect(executar).toHaveBeenCalledTimes(3);
  });

  it("servidor fora do ar na hora marcada: roda quando volta", async () => {
    const executar = vi.fn(async () => {});
    const t = umaVezPorDia(7, executar);
    await t(em("22T07:00"));
    await t(em("23T15:30"));
    expect(executar).toHaveBeenCalledTimes(2);
  });

  it("se falhar, a falha aparece e tenta de novo na próxima rodada", async () => {
    const executar = vi.fn<() => Promise<void>>().mockRejectedValueOnce(new Error("banco fora")).mockResolvedValue();
    const t = umaVezPorDia(7, executar);
    await expect(t(em("22T07:00"))).rejects.toThrow("banco fora");
    await t(em("22T07:15"));
    await t(em("22T07:30"));
    expect(executar).toHaveBeenCalledTimes(2);
  });
});

describe("iniciarAgendador", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-12-21T10:07:00Z") });
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
  });
  afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

  it("roda a cada 15 minutos nos quartos de hora, mesmo depois de uma falha", async () => {
    const horas: string[] = [];
    const parar = iniciarAgendador({
      tarefas: [{ nome: "t", executar: async (agora) => { horas.push(agora.toISOString().slice(11, 16)); throw new Error("x"); } }],
      cadaMin: 15, limiteMs: 10 * MIN, aoTravar: () => {},
    });
    await vi.advanceTimersByTimeAsync(40 * MIN);
    expect(horas).toEqual(["10:15", "10:30", "10:45"]);
    parar();
  });

  it("depois de parar, não roda mais", async () => {
    const executar = vi.fn(async () => {});
    iniciarAgendador({ tarefas: [{ nome: "t", executar }], cadaMin: 15, limiteMs: 10 * MIN, aoTravar: () => {} })();
    await vi.advanceTimersByTimeAsync(60 * MIN);
    expect(executar).not.toHaveBeenCalled();
  });

  it("não sobrepõe execuções e avisa quando uma trava", async () => {
    const executar = vi.fn(() => new Promise<void>(() => {}));
    const aoTravar = vi.fn();
    const parar = iniciarAgendador({ tarefas: [{ nome: "t", executar }], cadaMin: 15, limiteMs: 10 * MIN, aoTravar });
    await vi.advanceTimersByTimeAsync(17 * MIN);
    expect(aoTravar).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(20 * MIN);
    expect(aoTravar).toHaveBeenCalledOnce();
    expect(executar).toHaveBeenCalledOnce();
    parar();
  });
});
