import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { iniciarAgendador, proximaRodada, rodarTarefas } from "./agendador";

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
