// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from "vitest";

/** Uma mesa de som de mentira: conta o que começou a tocar e quando. */
class Falso {
  static feitos: Falso[] = [];
  state = "running";
  currentTime = 1;
  sampleRate = 100;
  destination = {};
  inicios: number[] = [];
  constructor() { Falso.feitos.push(this); }
  no() {
    const p = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
    const n: Record<string, unknown> = { connect: (x: unknown) => x, start: (t: number) => this.inicios.push(t), stop() {} };
    for (const k of ["gain", "frequency", "Q", "threshold", "ratio", "attack"]) n[k] = p();
    return n;
  }
  createGain = () => this.no(); createOscillator = () => this.no(); createBufferSource = () => this.no(); createBiquadFilter = () => this.no();
  createConvolver = () => this.no(); createDynamicsCompressor = () => this.no();
  createBuffer = (_: number, n: number) => ({ getChannelData: () => new Float32Array(n) });
  resume = vi.fn(async () => {});
}
let som: typeof import("./efeitos");
let energia: typeof import("./energia");
beforeEach(async () => {
  localStorage.clear();
  Falso.feitos = [];
  vi.stubGlobal("AudioContext", Falso);
  vi.resetModules();
  som = await import("./efeitos");
  energia = await import("./energia");
});
afterEach(() => vi.unstubAllGlobals());

it("só soa depois de um toque da pessoa, e todos os efeitos tocam", () => {
  som.soar("encaixe");
  expect(Falso.feitos).toHaveLength(0);
  som.acordarSom();
  som.acordarSom();
  expect(Falso.feitos).toHaveLength(1);
  for (const e of ["monta", "encaixe", "sobe", "solta", "nega", "toque", "portal"] as const) {
    const antes = Falso.feitos[0]!.inicios.length;
    som.soar(e);
    expect(Falso.feitos[0]!.inicios.length, e).toBeGreaterThan(antes);
  }
});
it("quem desligou o som não ouve nada", () => {
  som.acordarSom();
  localStorage.setItem("anubis:som", "nao");
  som.soar("portal");
  expect(Falso.feitos[0]!.inicios).toHaveLength(0);
});
it("sem áudio no aparelho, o rito segue mudo", () => {
  vi.stubGlobal("AudioContext", undefined);
  expect(() => { som.acordarSom(); som.soar("toque"); }).not.toThrow();
});
it("a energia do céu soa pelas mesmas regras: depois de um toque, e nunca para quem desligou o som", () => {
  const corre = { em: 0, tipo: "corrente", dura: 2, lado: 1 } as const;
  energia.soarEnergia(corre);
  expect(Falso.feitos).toHaveLength(0);
  som.acordarSom();
  for (const s of [corre, { em: 0, tipo: "estrela", nota: 40 }, { em: 0, tipo: "alinha", forte: true }] as const) {
    const antes = Falso.feitos[0]!.inicios.length;
    energia.soarEnergia(s);
    expect(Falso.feitos[0]!.inicios.length, s.tipo).toBeGreaterThan(antes);
  }
  localStorage.setItem("anubis:som", "nao");
  const antes = Falso.feitos[0]!.inicios.length;
  energia.soarEnergia(corre);
  expect(Falso.feitos[0]!.inicios).toHaveLength(antes);
});
