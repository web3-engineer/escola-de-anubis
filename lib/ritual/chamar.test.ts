import { describe, expect, it } from "vitest";
import { chamarServidor, SEM_CONEXAO } from "./chamar";

describe("chamarServidor", () => {
  it("devolve o valor quando a chamada dá certo", async () => {
    expect(await chamarServidor(async () => 42)).toEqual({ ok: true, valor: 42 });
  });

  it("sem internet (a chamada rejeita), vira uma mensagem em vez de estourar na tela", async () => {
    const r = await chamarServidor(async () => {
      throw new TypeError("Failed to fetch");
    });
    expect(r).toEqual({ ok: false, erro: SEM_CONEXAO });
  });

  it("o redirecionamento do Next (login expirado) não é engolido", async () => {
    const redirecionamento = Object.assign(new Error("NEXT_REDIRECT"), { digest: "NEXT_REDIRECT;replace;/;307;" });
    await expect(
      chamarServidor(async () => {
        throw redirecionamento;
      }),
    ).rejects.toBe(redirecionamento);
  });
});
