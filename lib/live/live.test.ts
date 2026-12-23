import { describe, expect, it, vi } from "vitest";
import { criarFreio } from "./limite";
import { grade, HORAS_MAX, lerRecado } from "./tipos";

vi.mock("server-only", () => ({}));
const { destino } = await import("./cuidar");

const AGORA = Date.parse("2026-12-23T20:00:00Z");
const ha = (s: number) => new Date(AGORA - s * 1000).toISOString();
const noAr = { estado: "ao_vivo", criada_em: ha(700), comecou_em: ha(600) };

describe("destino de uma live aberta", () => {
  it("segue enquanto quem transmite está na sala", () => expect(destino(noAr, true, undefined, AGORA)).toBe("segue"));
  it("espera pouco mais de um minuto por quem caiu, depois encerra", () => {
    expect(destino(noAr, false, undefined, AGORA)).toBe("esperar");
    expect(destino(noAr, false, AGORA - 60_000, AGORA)).toBe("esperar");
    expect(destino(noAr, false, AGORA - 80_000, AGORA)).toBe("encerrar");
  });
  it("encerra se a sala não existe mais ou se passou do tempo", () => {
    expect(destino(noAr, null, undefined, AGORA)).toBe("encerrar");
    expect(destino({ ...noAr, comecou_em: ha(HORAS_MAX * 3600 + 1) }, true, undefined, AGORA)).toBe("encerrar");
  });
  it("a que nunca começou some depois de vinte minutos", () => {
    const preparo = { estado: "preparando", comecou_em: null };
    expect(destino({ ...preparo, criada_em: ha(60) }, null, undefined, AGORA)).toBe("segue");
    expect(destino({ ...preparo, criada_em: ha(21 * 60) }, true, undefined, AGORA)).toBe("encerrar");
  });
});

describe("freio dos comentários", () => {
  it("segura quem passa do ritmo e solta depois, sem atrapalhar os outros", () => {
    const f = criarFreio(2, 1000);
    expect([f("a", 0), f("a", 10), f("a", 20), f("b", 20), f("a", 1005)]).toEqual([true, true, false, true, true]);
  });
});

describe("recados e tela", () => {
  it("ignora o que não é recado", () => {
    const b = (t: string) => new TextEncoder().encode(t);
    expect(lerRecado(b('{"t":"conversa","aberta":false}'))).toEqual({ t: "conversa", aberta: false });
    expect([lerRecado(b("lixo")), lerRecado(b("null")), lerRecado(b("{}"))]).toEqual([null, null, null]);
  });
  it("divide a tela conforme quem aparece", () => {
    expect(grade(1, false)).toEqual({ colunas: 1, linhas: 1 });
    expect([grade(2, false), grade(2, true)]).toEqual([{ colunas: 1, linhas: 2 }, { colunas: 2, linhas: 1 }]);
    expect([grade(3, true), grade(4, false)]).toEqual([{ colunas: 2, linhas: 2 }, { colunas: 2, linhas: 2 }]);
  });
});
