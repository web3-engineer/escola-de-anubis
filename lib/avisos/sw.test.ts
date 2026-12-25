import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";

/**
 * Executa public/sw.js num sandbox com um `self` falso e dispara os eventos de push e de clique.
 * O service worker é escrito à mão (sem build), então esta é a forma de testá-lo.
 */
function carregarSW(opcoes: { janelas?: { url: string; focada?: string[] }[]; fetch?: (r: unknown) => Promise<unknown>; guardado?: Record<string, unknown> } = {}) {
  const ouvintes: Record<string, (e: unknown) => void> = {};
  const mostradas: { titulo: string; opcoes: Record<string, unknown> }[] = [];
  const abertas: string[] = [];
  const navegadas: string[] = [];
  const focadas: string[] = [];
  const janelas = (opcoes.janelas ?? []).map((j) => ({
    url: j.url,
    focus: async () => void focadas.push(j.url),
    navigate: async (u: string) => void navegadas.push(u),
  }));
  const self = {
    location: { origin: "https://escola.exemplo" },
    registration: { showNotification: async (titulo: string, o: Record<string, unknown>) => void mostradas.push({ titulo, opcoes: o }) },
    clients: { claim: async () => {}, matchAll: async () => janelas, openWindow: async (u: string) => void abertas.push(u) },
    skipWaiting: async () => {},
    addEventListener: (tipo: string, fn: (e: unknown) => void) => void (ouvintes[tipo] = fn),
  };
  const sandbox = { self, caches: { open: async () => ({ addAll: async () => {} }), keys: async () => [], delete: async () => true, match: async (r: unknown) => opcoes.guardado?.[r as string] }, fetch: opcoes.fetch ?? (async () => ({ ok: false })), setTimeout: (f: () => void) => setTimeout(f, 0), URL, Response, console };
  vm.runInNewContext(fs.readFileSync(path.join(process.cwd(), "public", "sw.js"), "utf8"), sandbox);

  const disparar = async (tipo: string, evento: Record<string, unknown>) => {
    const esperas: Promise<unknown>[] = [];
    ouvintes[tipo]?.({ ...evento, waitUntil: (p: Promise<unknown>) => esperas.push(p) });
    await Promise.all(esperas);
  };
  return { ouvintes, mostradas, abertas, navegadas, focadas, disparar };
}

const comJson = (obj: unknown) => ({ json: () => obj });

describe("service worker: push", () => {
  it("mostra a notificação com título, texto e destino do payload", async () => {
    const sw = carregarSW();
    await sw.disparar("push", { data: comJson({ titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href: "/ritual" }) });
    expect(sw.mostradas).toHaveLength(1);
    expect(sw.mostradas[0]!.titulo).toBe("Escola de Anúbis");
    expect(sw.mostradas[0]!.opcoes).toMatchObject({ body: "Seu ritual de hoje está pronto.", icon: "/icones/icone-192.png", data: { href: "/ritual" } });
  });

  it("payload inválido ou vazio ainda mostra o aviso genérico (o push precisa sempre mostrar algo)", async () => {
    const sw = carregarSW();
    await sw.disparar("push", { data: { json: () => { throw new Error("json ruim"); } } });
    await sw.disparar("push", { data: null });
    expect(sw.mostradas).toHaveLength(2);
    for (const m of sw.mostradas) {
      expect(m.titulo).toBe("Escola de Anúbis");
      expect(m.opcoes).toMatchObject({ body: "Seu ritual de hoje está pronto.", data: { href: "/ritual" } });
    }
  });

  it("um href de outro site vira /ritual", async () => {
    const sw = carregarSW();
    for (const href of ["https://atacante.com/", "//atacante.com/x", "javascript:alert(1)", 42]) {
      await sw.disparar("push", { data: comJson({ titulo: "t", corpo: "c", href }) });
    }
    expect(sw.mostradas).toHaveLength(4);
    for (const m of sw.mostradas) expect(m.opcoes).toMatchObject({ data: { href: "/ritual" } });
  });
});

describe("service worker: clique na notificação", () => {
  const clique = (href: string) => ({ notification: { close: () => {}, data: { href } } });

  it("abre uma janela no destino quando o app não está aberto", async () => {
    const sw = carregarSW();
    await sw.disparar("notificationclick", clique("/ritual"));
    expect(sw.abertas).toEqual(["https://escola.exemplo/ritual"]);
  });

  it("foca e leva a janela já aberta da Escola ao destino", async () => {
    const sw = carregarSW({ janelas: [{ url: "https://escola.exemplo/templo" }] });
    await sw.disparar("notificationclick", clique("/ritual"));
    expect(sw.navegadas).toEqual(["https://escola.exemplo/ritual"]);
    expect(sw.focadas).toEqual(["https://escola.exemplo/templo"]);
    expect(sw.abertas).toEqual([]);
  });

  it("abre o produto específico sem sair do app", async () => {
    const sw = carregarSW({ janelas: [{ url: "https://escola.exemplo/templo" }] });
    await sw.disparar("push", { data: comJson({ titulo: "Descoberta", corpo: "Uma sugestão", href: "/recomendacoes?produto=42" }) });
    expect(sw.mostradas[0]!.opcoes).toMatchObject({ tag: "loja", data: { href: "/recomendacoes?produto=42" } });
    await sw.disparar("notificationclick", clique("/recomendacoes?produto=42"));
    expect(sw.navegadas).toEqual(["https://escola.exemplo/recomendacoes?produto=42"]);
  });

  it("não usa janela de outra origem e nunca abre outro site", async () => {
    const sw = carregarSW({ janelas: [{ url: "https://outro.site/" }] });
    await sw.disparar("notificationclick", clique("https://atacante.com/"));
    expect(sw.focadas).toEqual([]);
    expect(sw.abertas).toEqual(["https://escola.exemplo/ritual"]);
  });
});

describe("service worker: abrir uma página", () => {
  const abrir = async (falhas: number) => {
    let vezes = 0;
    const sw = carregarSW({
      guardado: { "/offline": "tela sem conexão" },
      fetch: async (r) => {
        if (typeof r === "string") return { ok: false };
        if (++vezes <= falhas) throw new TypeError("sem sinal");
        return { ok: true, redirected: false };
      },
    });
    let resposta: Promise<unknown> | undefined;
    sw.ouvintes.fetch!({ request: { method: "GET", mode: "navigate", url: "https://escola.exemplo/forum" }, respondWith: (p: Promise<unknown>) => (resposta = p), waitUntil: () => {} });
    return { resposta: await resposta, vezes };
  };

  it("o sinal falha uma vez: tenta de novo e abre a página", async () => {
    expect(await abrir(1)).toEqual({ resposta: { ok: true, redirected: false }, vezes: 2 });
  });

  it("sem sinal de verdade: a tela sem conexão, depois de duas tentativas", async () => {
    expect(await abrir(9)).toEqual({ resposta: "tela sem conexão", vezes: 2 });
  });
});
