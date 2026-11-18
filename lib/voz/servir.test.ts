import { describe, expect, it, vi } from "vitest";
import { limitesVoz } from "./cota";
import { chaveVoz } from "./chave";
import { servirVoz, type DepVoz } from "./servir";

const MB = 1024 * 1024;
const FRASE = "Ísis ensinou a Hórus os mistérios do céu. ";

function falso(secoes: Record<string, string>, extra: Partial<{ pedidos: number; trafego: number; cache: { chave: string; bytes: number; ultimo_uso: string }[]; ttsFalha: boolean; limites: ReturnType<typeof limitesVoz> }> = {}) {
  const cache = new Map((extra.cache ?? []).map((c) => [c.chave, { ...c }]));
  const enviados: string[] = [];
  const apagadosStorage: string[] = [];
  let trafego = extra.trafego ?? 0;
  let pedidos = extra.pedidos ?? 0;
  const tts = vi.fn(async (t: string) => {
    if (extra.ttsFalha) throw new Error("caiu");
    return { pcm: new Int16Array(2400 + t.length), taxa: 24000 };
  });
  const dep: DepVoz = {
    limites: extra.limites ?? limitesVoz({}),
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
      apagarCache: async (ks) => ks.forEach((k) => cache.delete(k)),
      contarPedidos: async () => pedidos,
      registrarPedido: async () => void pedidos++,
      trafegoDoMes: async () => trafego,
      somarTrafego: async (_m, b) => (trafego += b),
    },
    storage: {
      enviar: async (k) => void enviados.push(k),
      apagar: async (ks) => void apagadosStorage.push(...ks),
      urlAssinada: async (k) => `https://assinada/${k}`,
    },
  };
  return { dep, tts, cache, enviados, apagadosStorage, get trafego() { return trafego; }, get pedidos() { return pedidos; } };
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

  it("áudio já guardado → url, marca uso e soma tráfego, sem sintetizar", async () => {
    const chave = chaveVoz("livro", "I-1", FRASE.trim());
    const f = falso({ "I-1": FRASE }, { cache: [{ chave, bytes: 1000, ultimo_uso: "2026-11-01" }] });
    expect(await pedir(f.dep)).toEqual({ tipo: "url", url: `https://assinada/${chave}` });
    expect(f.tts).not.toHaveBeenCalled();
    expect(f.cache.get(chave)!.ultimo_uso).toBe("2026-11-18T12:00:00Z");
    expect(f.trafego).toBe(1000);
  });

  it("áudio novo → um TTS por pedaço, grava no bucket e no cache, conta o pedido", async () => {
    const longo = FRASE.repeat(120);
    const f = falso({ "I-1": longo });
    const r = await pedir(f.dep);
    expect(r.tipo).toBe("url");
    expect(f.tts).toHaveBeenCalledTimes(2);
    expect(f.enviados).toHaveLength(1);
    expect(f.cache.size).toBe(1);
    expect(f.pedidos).toBe(1);
    expect(f.trafego).toBeGreaterThan(0);
  });

  it("20 pedidos no último minuto → 429 com voz simples, sem sintetizar", async () => {
    const f = falso({ "I-1": FRASE }, { pedidos: 20 });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 429, usarVozSimples: true });
    expect(f.tts).not.toHaveBeenCalled();
  });

  it("tráfego do mês esgotado → 503 com voz simples, mesmo com áudio guardado", async () => {
    const chave = chaveVoz("livro", "I-1", FRASE.trim());
    const f = falso({ "I-1": FRASE }, { trafego: 4500 * MB, cache: [{ chave, bytes: 1000, ultimo_uso: "2026-11-01" }] });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 503, usarVozSimples: true });
  });

  it("passou do teto ao gravar → apaga os menos ouvidos do bucket e do cache", async () => {
    const velhos = [1, 2, 3].map((i) => ({ chave: `velho-${i}`, bytes: 300 * MB, ultimo_uso: `2026-10-0${i}` }));
    const f = falso({ "I-1": FRASE }, { cache: velhos });
    await pedir(f.dep);
    expect(f.apagadosStorage).toEqual(["velho-1", "velho-2"]);
    expect(f.cache.has("velho-1")).toBe(false);
    expect(f.cache.has("velho-3")).toBe(true);
  });

  it("TTS falhou → 503 com voz simples", async () => {
    const f = falso({ "I-1": FRASE }, { ttsFalha: true });
    expect(await pedir(f.dep)).toMatchObject({ tipo: "erro", status: 503, usarVozSimples: true });
    expect(f.enviados).toHaveLength(0);
  });
});
