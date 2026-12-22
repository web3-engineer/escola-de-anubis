// @vitest-environment jsdom
import { beforeEach, expect, it, vi } from "vitest";
import { lerEstado, pedirInstalacao } from "./instalar";
import { ROTEIRO_INSTALAR } from "./roteiroInstalar";

type J = Window & { __anubisInstalar?: unknown; __anubisInstalado?: boolean };
const w = window as J;
const janela = (userAgent: string, maxTouchPoints = 0, app = false) => ({ navigator: { userAgent, maxTouchPoints }, matchMedia: () => ({ matches: app }) }) as unknown as Parameters<typeof lerEstado>[0];

beforeEach(() => {
  delete w.__anubisInstalar;
  delete w.__anubisInstalado;
  window.matchMedia = (() => ({ matches: false })) as unknown as typeof window.matchMedia;
});

it("reconhece app aberto, iPhone, iPad e os demais", () => {
  expect(lerEstado(janela("qualquer", 0, true))).toBe("instalado");
  expect(lerEstado(janela("Mozilla/5.0 (iPhone; CPU iPhone OS 19_0)"))).toBe("iphone");
  expect(lerEstado(janela("Mozilla/5.0 (Macintosh; Intel Mac OS X)", 5))).toBe("iphone");
  expect(lerEstado(janela("Mozilla/5.0 (Macintosh; Intel Mac OS X)"))).toBe("computador");
  expect(lerEstado(janela("Mozilla/5.0 (Linux; Android 14; Pixel 8)", 5))).toBe("android");
});

it("a oferta do navegador fica guardada, sem aparecer, até a pessoa pedir", async () => {
  new Function(ROTEIRO_INSTALAR)();
  const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome: "accepted" }) });
  window.dispatchEvent(e);
  expect(e.defaultPrevented).toBe(true);
  expect(e.prompt).not.toHaveBeenCalled();
  expect(lerEstado()).toBe("pronto");
  expect(await pedirInstalacao()).toBe(true);
  expect(lerEstado()).toBe("instalado");
});

it("quem recusa não fica como instalado, e a oferta gasta não é reusada", async () => {
  w.__anubisInstalar = { prompt: vi.fn(async () => {}), userChoice: Promise.resolve({ outcome: "dismissed" }) };
  expect(await pedirInstalacao()).toBe(false);
  expect(lerEstado()).toBe("computador");
  expect(await pedirInstalacao()).toBe(false);
});
