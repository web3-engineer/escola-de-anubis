import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { criarSalvador } from "./salvador";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("criarSalvador", () => {
  it("agrupa a digitação e salva uma vez, com o último texto, depois do atraso", async () => {
    const salvar = vi.fn(async (texto: string) => void texto);
    const s = criarSalvador(salvar, 1000);
    s.mudou("a");
    s.mudou("ab");
    await vi.advanceTimersByTimeAsync(500);
    s.mudou("abc");
    await vi.advanceTimersByTimeAsync(999);
    expect(salvar).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(salvar).toHaveBeenCalledTimes(1);
    expect(salvar).toHaveBeenCalledWith("abc");
  });
  it("descarregar salva já o pendente e não salva de novo depois", async () => {
    const salvar = vi.fn(async (texto: string) => void texto);
    const s = criarSalvador(salvar, 1000);
    s.mudou("x");
    await s.descarregar();
    expect(salvar).toHaveBeenCalledWith("x");
    await vi.advanceTimersByTimeAsync(5000);
    expect(salvar).toHaveBeenCalledTimes(1);
  });
  it("descarregar sem pendência não chama salvar", async () => {
    const salvar = vi.fn(async (texto: string) => void texto);
    await criarSalvador(salvar, 1000).descarregar();
    expect(salvar).not.toHaveBeenCalled();
  });
  it("descarregar espera a gravação em andamento", async () => {
    let terminou = false;
    const salvar = vi.fn(async () => { await new Promise((r) => setTimeout(r, 300)); terminou = true; });
    const s = criarSalvador(salvar, 1000);
    s.mudou("y");
    await vi.advanceTimersByTimeAsync(1000);
    const d = s.descarregar();
    await vi.advanceTimersByTimeAsync(300);
    await d;
    expect(terminou).toBe(true);
    expect(salvar).toHaveBeenCalledTimes(1);
  });
  it("cancelar descarta o pendente e espera a gravação em andamento", async () => {
    let terminou = false;
    const salvar = vi.fn(async () => { await new Promise((r) => setTimeout(r, 300)); terminou = true; });
    const s = criarSalvador(salvar, 1000);
    s.mudou("primeiro");
    await vi.advanceTimersByTimeAsync(1000);
    s.mudou("segundo");
    const c = s.cancelar();
    await vi.advanceTimersByTimeAsync(300);
    await c;
    expect(terminou).toBe(true);
    await vi.advanceTimersByTimeAsync(5000);
    expect(salvar).toHaveBeenCalledTimes(1);
    s.mudou("depois");
    await vi.advanceTimersByTimeAsync(5000);
    expect(salvar).toHaveBeenCalledTimes(1);
  });
});

