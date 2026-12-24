import { describe, expect, it, vi } from "vitest";
import { chaveVoz } from "./chave";
import { limitesVoz } from "./cota";
import { servirVoz, type DepVoz } from "./servir";

const MB = 1024 * 1024;
const FRASE = "Ísis ensinou a Hórus os mistérios do céu. ";

type Opcoes = Partial<{
  reserva: "ok" | "total" | "minuto" | "dia";
  trafego: number;
  cache: { chave: string; bytes: number; ultimo_uso: string }[];
  semObjeto: string[];
  ttsFalha: boolean;
  ttsDemora: number;
  reservaVoz: boolean;
}>;

function falso(secoes: Record<string, string>, op: Opcoes = {}) {
  const cache = new Map((op.cache ?? []).map((c) => [c.chave, { ...c }]));
  const objetos = new Set((op.cache ?? []).map((c) => c.chave).filter((k) => !(op.semObjeto ?? []).includes(k)));
  const ordem: string[] = [];
  const reservas: boolean[] = [];
  let trafego = op.trafego ?? 0;
  let simultaneos = 0;
  let picoSimultaneos = 0;
  const tts = vi.fn(async (t: string) => {
    if (op.ttsFalha) throw new Error("caiu");
    simultaneos++;
    picoSimultaneos = Math.max(picoSimultaneos, simultaneos);
    await new Promise((r) => setTimeout(r, op.ttsDemora ?? 0));
    simultaneos--;
    return { pcm: new Int16Array(2400 + t.length), taxa: 24000 };
  });
  const segunda = vi.fn(async (t: string) => ({ pcm: new Int16Array(1200 + t.length), taxa: 22050 }));
  const dep: DepVoz = {
    ...(op.reservaVoz ? { ttsReserva: segunda } : {}),
    limites: limitesVoz({}),
    agora: () => new Date("2026-11-18T12:00:00Z"),
    lerTraducao: (obra, ancora) => (obra === "livro" && ancora in secoes ? secoes[ancora]! : null),
    tts,
    db: {
      acharCache: async (k) => (cache.has(k) ? { bytes: cache.get(k)!.bytes } : null),
      tocarCache: async (k) => void (cache.get(k)!.ultimo_uso = "2026-11-18T12:00:00Z"),
      gravarCache: async (r) => void cache.set(r.chave, { chave: r.chave, bytes: r.bytes, ultimo_uso: "2026-11-18T12:00:00Z" }),
      listarCache: async () => {
        const antigos = [...cache.values()].sort((a, b) => a.ultimo_uso.localeCompare(b.ultimo_uso));
        return { total: antigos.reduce((n, c) => n + c.bytes, 0), antigos };
      },
      apagarCache: async (ks) => {
        ordem.push(`linhas:${ks.join(",")}`);
        ks.forEach((k) => cache.delete(k));
      },
      reservar: async (_u, novo) => {
        reservas.push(novo);
        return op.reserva ?? "ok";
      },
      trafegoDoMes: async () => trafego,
      somarTrafego: async (_m, b) => (trafego += b),
    },
    storage: {
      enviar: async (k) => void objetos.add(k),
      apagar: async (ks) => {
        ordem.push(`arquivos:${ks.join(",")}`);
        ks.forEach((k) => objetos.delete(k));
      },
      baixar: async (k) => (objetos.has(k) ? new Uint8Array(cache.get(k)?.bytes ?? 10) : null),
    },
  };
  return { dep, tts, segunda, cache, objetos, ordem, reservas, get trafego() { return trafego; }, get pico() { return picoSimultaneos; } };
}

const pedir = (dep: DepVoz, ancora = "I-1") => servirVoz({ obra: "livro", ancora, userId: "u1" }, dep);

describe("servirVoz", () => {
  it("obra ou âncora inexistente → 404 sem sintetizar", async () => {
    const f = falso({ "I-1": FRASE });
    expect(await pedir(f.dep, "Z-9")).toMatchObject({ tipo: "erro", status: 404 });
    expect(await servirVoz({ obra: "outra", ancora: "I-1", userId: "u1" }, f.dep)).toMatchObject({ tipo: "erro", status: 404 });
    expect(f.tts).not.toHaveBeenCalled();
  });

  it("parágrafo sem fala (só hieróglifo) → vazio sem sintetizar", async () => {
    const f = falso({ "I-1": "[hieróglifo]" });
    expect(await pedir(f.dep)).toEqual({ tipo: "vazio" });
    expect(f.tts).not.toHaveBeenCalled();
  });

  it("áudio já guardado → devolve os bytes, marca uso, conta tráfego e reserva como pedido comum", async () => {
    const chave = chaveVoz("livro", "I-1", FRASE.trim());
    const f = falso({ "I-1": FRASE }, { cache: [{ chave, bytes: 1000, ultimo_uso: "2026-11-01" }] });
    const r = await pedir(f.dep);
    expect(r).toMatchObject({ tipo: "audio", chave });
    expect(r.tipo === "audio" && r.mp3.length).toBe(1000);
    expect(f.tts).not.toHaveBeenCalled();
    expect(f.cache.get(chave)!.ultimo_uso).toBe("2026-11-18T12:00:00Z");
    expect(f.trafego).toBe(1000);
    expect(f.reservas).toEqual([false]);
  });

  it("áudio novo → um TTS por pedaço, grava no bucket e no cache, reserva como síntese nova", async () => {
    const f = falso({ "I-1": FRASE.repeat(120) });
    const r = await pedir(f.dep);
    expect(r.tipo).toBe("audio");
    expect(f.tts).toHaveBeenCalledTimes(2);
    expect(f.objetos.size).toBe(1);
    expect(f.cache.size).toBe(1);
    expect(f.reservas).toEqual([true]);
    expect(f.trafego).toBeGreaterThan(0);
  });

  it("parágrafo longo: pedaços sintetizados em paralelo (até 4), na ordem certa", async () => {
    const f = falso({ "I-1": FRASE.repeat(500) }, { ttsDemora: 20 });
    const r = await pedir(f.dep);
    expect(r.tipo).toBe("audio");
    expect(f.tts.mock.calls.length).toBeGreaterThanOrEqual(5);
    expect(f.pico).toBeGreaterThan(1);
    expect(f.pico).toBeLessThanOrEqual(4);
  });

  it("reserva recusada (minuto, dia ou total) → 429 com voz simples, sem sintetizar", async () => {
    for (const reserva of ["minuto", "dia", "total"] as const) {
      const f = falso({ "I-1": FRASE }, { reserva });
      expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 429, usarVozSimples: true });
      expect(f.tts).not.toHaveBeenCalled();
    }
  });

  it("tráfego do mês esgotado → 503 com voz simples, mesmo com áudio guardado", async () => {
    const chave = chaveVoz("livro", "I-1", FRASE.trim());
    const f = falso({ "I-1": FRASE }, { trafego: 4500 * MB, cache: [{ chave, bytes: 1000, ultimo_uso: "2026-11-01" }] });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 503, usarVozSimples: true });
  });

  it("passou do teto ao gravar → apaga as linhas ANTES dos arquivos, os menos ouvidos primeiro", async () => {
    const velhos = [1, 2, 3].map((i) => ({ chave: `velho-${i}`, bytes: 300 * MB, ultimo_uso: `2026-10-0${i}` }));
    const f = falso({ "I-1": FRASE }, { cache: velhos });
    await pedir(f.dep);
    expect(f.ordem).toEqual(["linhas:velho-1,velho-2", "arquivos:velho-1,velho-2"]);
    expect(f.cache.has("velho-3")).toBe(true);
  });

  it("linha no cache mas arquivo sumiu → apaga a linha e sintetiza de novo", async () => {
    const chave = chaveVoz("livro", "I-1", FRASE.trim());
    const f = falso({ "I-1": FRASE }, { cache: [{ chave, bytes: 1000, ultimo_uso: "2026-11-01" }], semObjeto: [chave] });
    const r = await pedir(f.dep);
    expect(r.tipo).toBe("audio");
    expect(f.tts).toHaveBeenCalledTimes(1);
    expect(f.objetos.has(chave)).toBe(true);
    expect(f.reservas).toEqual([false, true]);
  });

  it("TTS falhou → 503 com voz simples, nada gravado", async () => {
    const f = falso({ "I-1": FRASE }, { ttsFalha: true });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 503, usarVozSimples: true });
    expect(f.objetos.size).toBe(0);
  });

  it("a Leda falhou → a voz do nosso servidor lê, e fica guardada à parte para a Leda poder voltar", async () => {
    const calar = vi.spyOn(console, "error").mockImplementation(() => {});
    const f = falso({ "I-1": FRASE }, { ttsFalha: true, reservaVoz: true });
    expect((await pedir(f.dep)).tipo).toBe("audio");
    expect((await pedir(f.dep)).tipo).toBe("audio");
    expect(f.segunda).toHaveBeenCalledTimes(1);
    const daLeda = chaveVoz("livro", "I-1", FRASE.trim());
    expect([...f.cache.keys()]).toEqual([chaveVoz("livro", "I-1", FRASE.trim(), "servidor")]);
    expect(f.cache.has(daLeda)).toBe(false);
    f.tts.mockImplementation(async () => ({ pcm: new Int16Array(2400), taxa: 24000 }));
    expect(await pedir(f.dep)).toMatchObject({ tipo: "audio", chave: daLeda });
    calar.mockRestore();
  });

  it("a falha da Leda fica registrada, para ninguém descobrir só pelo ouvido", async () => {
    const erro = vi.spyOn(console, "error").mockImplementation(() => {});
    const f = falso({ "I-1": FRASE }, { ttsFalha: true });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 503, usarVozSimples: true });
    expect(erro).toHaveBeenCalledWith("[voz]", "Leda:", "caiu");
    erro.mockRestore();
  });
});
