import { beforeEach, expect, it } from "vitest";
import { alvoAtual, avancar, CAMADAS, desenharMandala, letras, preencher, TOTAL } from "./mandala";

const zerar = () => {
  preencher("principios", 0);
  avancar(0, true);
};
/** Quantos grupos de traços a mandala desenha agora, e até que distância do centro (em raios da roda). */
function pintar() {
  let grupos = 0;
  let longe = 0;
  const ver = (x: number, y: number) => {
    longe = Math.max(longe, Math.hypot(x, y));
  };
  const c = { save() {}, restore() {}, translate() {}, rotate() {}, beginPath() {}, moveTo: ver, lineTo: ver, stroke: () => grupos++, arc: (x: number, y: number, r: number, de: number, ate: number) => { for (let i = 0; i <= 8; i++) ver(x + r * Math.cos(de + ((ate - de) * i) / 8), y + r * Math.sin(de + ((ate - de) * i) / 8)); } };
  desenharMandala(c as unknown as CanvasRenderingContext2D, 0, 0, 1, 0, { ouro: "", claro: "", apagado: "", luz: "", brasa: "" });
  return { grupos, longe };
}
beforeEach(zerar);

it("as camadas somam na ordem do rito e a fração fica entre o começo de uma e o da seguinte", () => {
  let antes = -1;
  for (const c of CAMADAS) {
    preencher(c, 0);
    const vazio = alvoAtual();
    expect(vazio).toBeGreaterThan(antes);
    antes = vazio;
    preencher(c, 5);
    expect(alvoAtual()).toBeGreaterThan(vazio);
  }
  expect(alvoAtual()).toBe(TOTAL);
  preencher();
  expect(alvoAtual()).toBe(TOTAL);
});

it("desenha aos poucos até o alvo, sossega, e apagar recolhe os traços", () => {
  expect(pintar().grupos).toBe(0);
  preencher("nome", 1);
  avancar(0.05, false);
  const cedo = pintar().grupos;
  expect(cedo).toBeGreaterThan(0);
  expect(cedo).toBeLessThan(alvoAtual());
  for (let i = 0; i < 400; i++) avancar(0.05, false);
  expect(pintar().grupos).toBe(alvoAtual());
  expect(avancar(0.05, false)).toBe(false);
  preencher("nome", 0);
  for (let i = 0; i < 40; i++) avancar(0.05, false);
  expect(pintar().grupos).toBe(alvoAtual());
});

it("com menos movimento, aparece pronta de uma vez", () => {
  preencher();
  avancar(0.016, true);
  expect(pintar().grupos).toBe(TOTAL);
  expect(avancar(0.016, true)).toBe(false);
});

it("inteira, cabe na altura do celular (a roda em repouso ocupa 36% dela)", () => {
  preencher();
  avancar(0, true);
  expect(pintar().longe * 0.36).toBeLessThan(0.5);
});

it("letras: espaços nas pontas não contam e nunca passa de um", () => {
  expect([letras("  ", 10), letras(" ana ", 10), letras("a".repeat(30), 10)]).toEqual([0, 0.3, 1]);
});
