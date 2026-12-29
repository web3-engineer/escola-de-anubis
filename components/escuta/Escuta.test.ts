// @vitest-environment jsdom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, expect, it, vi } from "vitest";
import { Escuta } from "./Escuta";

vi.mock("@/lib/ressonancia/tocador", () => ({ pausarTerra: vi.fn() }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); document.body.replaceChildren(); });

function montar() {
  const host = document.body.appendChild(document.createElement("div"));
  const raiz = createRoot(host);
  act(() => raiz.render(createElement(Escuta)));
  return { host, raiz };
}

it("avisa quando o microfone é negado", async () => {
  vi.stubGlobal("AudioContext", class { state = "running"; resume() { return Promise.resolve(); } close() { return Promise.resolve(); } });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockRejectedValue(Object.assign(new Error(), { name: "NotAllowedError" })) } });
  const { host, raiz } = montar();
  await act(async () => { host.querySelector("button")!.click(); });
  expect(host.textContent).toContain("permissão para usar o microfone");
  act(() => raiz.unmount());
});

it("encerra o microfone depois da leitura e cria um tom a partir do pico", async () => {
  let proximo!: FrameRequestCallback;
  const parar = vi.fn();
  const iniciar = vi.fn();
  const fechar = vi.fn().mockResolvedValue(undefined);
  vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => { proximo = f; return 1; });
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  const ganho = { gain: { setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() }, connect: vi.fn() };
  const osciladores: { frequency: { value: number } }[] = [];
  vi.stubGlobal("AudioContext", class {
    state = "running"; sampleRate = 48000; currentTime = 0; destination = {};
    resume() { return Promise.resolve(); } close = fechar;
    createMediaStreamSource() { return { connect: vi.fn(), disconnect: vi.fn() }; }
    createAnalyser() { return { fftSize: 4096, frequencyBinCount: 2048, smoothingTimeConstant: 0, getFloatFrequencyData(dados: Float32Array) { dados.fill(-100); dados[80] = -20; } }; }
    createOscillator() { const osc = { frequency: { value: 0 }, type: "", connect: vi.fn(() => ganho), start: iniciar }; osciladores.push(osc); return osc; }
    createGain() { return ganho; }
  });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [{ stop: parar }] }) } });
  const { host, raiz } = montar();
  await act(async () => { host.querySelector("button")!.click(); });
  expect(host.textContent).toContain("Ouvindo por quatro segundos");
  act(() => proximo(performance.now() + 4100));
  expect(parar).toHaveBeenCalledOnce();
  expect(iniciar).toHaveBeenCalledTimes(2);
  expect(osciladores[0].frequency.value).toBe(938);
  expect(osciladores[1].frequency.value).toBe(1407);
  expect(host.textContent).toContain("938 Hz");
  act(() => Array.from(host.querySelectorAll("button")).find((b) => b.textContent === "Parar som")!.click());
  expect(fechar).toHaveBeenCalledOnce();
  act(() => raiz.unmount());
});

it("cancela uma permissão pendente sem deixar o microfone ligado", async () => {
  let permitir!: (s: unknown) => void;
  const parar = vi.fn();
  vi.stubGlobal("AudioContext", class { state = "running"; resume() { return Promise.resolve(); } close() { return Promise.resolve(); } });
  Object.defineProperty(navigator, "mediaDevices", { configurable: true, value: { getUserMedia: () => new Promise((r) => { permitir = r; }) } });
  const { host, raiz } = montar();
  await act(async () => { host.querySelector("button")!.click(); });
  act(() => host.querySelector("button")!.click());
  await act(async () => permitir({ getTracks: () => [{ stop: parar }] }));
  expect(parar).toHaveBeenCalledOnce();
  expect(host.textContent).toContain("Começar escuta");
  act(() => raiz.unmount());
});
