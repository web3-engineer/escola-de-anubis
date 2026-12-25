import { describe, expect, it, vi } from "vitest";
import { existeAtualizacao, servidorResponde, trocarWorker } from "./atualizacao";

describe("verificação de atualização", () => {
  it("identifica um deployment novo e evita cache", async () => {
    const buscar = vi.fn().mockResolvedValue(new Response(JSON.stringify({ versao: "nova" }), { status: 200 }));
    expect(await existeAtualizacao("antiga", buscar)).toBe(true);
    expect(buscar).toHaveBeenCalledWith("/api/versao", { cache: "no-store" });
  });
  it("não mostra atualização para a versão atual ou uma resposta inválida", async () => {
    for (const corpo of [{ versao: "atual" }, { versao: "" }, {}, null]) {
      expect(await existeAtualizacao("atual", vi.fn().mockResolvedValue(new Response(JSON.stringify(corpo))))).toBe(false);
    }
  });
  it("ignora falhas de rede e respostas de erro", async () => {
    expect(await existeAtualizacao("atual", vi.fn().mockRejectedValue(new Error("offline")))).toBe(false);
    expect(await existeAtualizacao("atual", vi.fn().mockResolvedValue(new Response("erro", { status: 503 })))).toBe(false);
  });
});

const registro = (r: object) => async () => r as ServiceWorkerRegistration;

describe("trocar o service worker nunca impede a atualização", () => {
  it("segue adiante quando a busca falha, trava ou nem há worker", async () => {
    await trocarWorker(registro({ update: () => Promise.reject(new Error("503")) }), 50);
    await trocarWorker(registro({ update: () => new Promise(() => {}) }), 50);
    await trocarWorker(() => new Promise(() => {}), 50);
    await trocarWorker(async () => undefined, 50);
  });
  it("não espera para sempre um worker que não termina de instalar", async () => {
    const instalando = Object.assign(new EventTarget(), { state: "installing" });
    await trocarWorker(registro({ update: async () => {}, installing: instalando }), 50);
  });
  it("segue logo que o worker novo assume, e acorda o que estava à espera", async () => {
    const novo = Object.assign(new EventTarget(), { state: "installed", postMessage: vi.fn() });
    novo.postMessage.mockImplementation(() => setTimeout(() => { novo.state = "activated"; novo.dispatchEvent(new Event("statechange")); }, 10));
    const t = Date.now();
    await trocarWorker(registro({ update: async () => {}, waiting: novo }), 5000);
    expect(novo.postMessage).toHaveBeenCalledWith("ativar");
    expect(Date.now() - t).toBeLessThan(1000);
  });
});

describe("só recarrega com o servidor de pé", () => {
  it("espera o servidor voltar de um reinício", async () => {
    const buscar = vi.fn().mockResolvedValueOnce(new Response("", { status: 502 })).mockRejectedValueOnce(new Error("caiu")).mockResolvedValue(new Response("{}"));
    expect(await servidorResponde(buscar, 4, 1)).toBe(true);
    expect(buscar).toHaveBeenCalledTimes(3);
  });
  it("desiste quando ele não responde, mesmo que o pedido fique pendurado", async () => {
    expect(await servidorResponde(vi.fn().mockResolvedValue(new Response("", { status: 502 })), 2, 1)).toBe(false);
    expect(await servidorResponde(vi.fn(() => new Promise<Response>(() => {})), 2, 1, 20)).toBe(false);
  });
});
