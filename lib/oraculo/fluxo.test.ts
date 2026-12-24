import { describe, expect, it, vi } from "vitest";
import { consumirTurno } from "./fluxo";
import type { Evento, Resultado } from "./motor";

const RESULTADO: Resultado = { turno: [], blocos: [], texto: "ok", recusou: false, acoes: [], links: [], lido: [], tokensEntrada: 1, tokensSaida: 1 };
const ACAO: Evento = { tipo: "acao", nome: "guardar_no_caderno", rotulo: "Guardado no seu caderno", href: "/selo/caderno" };

/** Gerador falso que registra até onde foi consumido e se foi encerrado. */
function gerador(eventos: Evento[], fim: Resultado | Error = RESULTADO) {
  const estado = { produzidos: 0, encerrado: false };
  async function* g(): AsyncGenerator<Evento, Resultado> {
    try {
      for (const e of eventos) {
        estado.produzidos++;
        yield e;
      }
      if (fim instanceof Error) throw fim;
      return fim;
    } finally {
      estado.encerrado = true;
    }
  }
  return { g: g(), estado };
}

describe("consumirTurno", () => {
  it("com a pessoa conectada, repassa tudo e devolve o resultado", async () => {
    const { g } = gerador([{ tipo: "texto", t: "a" }, ACAO, { tipo: "texto", t: "b" }]);
    const enviar = vi.fn();
    expect(await consumirTurno(g, enviar, () => true)).toBe(RESULTADO);
    expect(enviar).toHaveBeenCalledTimes(3);
  });

  it("desconectou antes de qualquer escrita: para o gerador e não guarda nada", async () => {
    const { g, estado } = gerador([{ tipo: "texto", t: "a" }, { tipo: "texto", t: "b" }, ACAO]);
    let conectado = true;
    const enviar = vi.fn(() => { conectado = false; });
    expect(await consumirTurno(g, enviar, () => conectado)).toBeNull();
    expect(estado.produzidos).toBe(1);
    expect(estado.encerrado).toBe(true);
  });

  it("desconectou depois de uma escrita: vai até o fim para o turno ser guardado", async () => {
    const { g, estado } = gerador([{ tipo: "texto", t: "a" }, ACAO, { tipo: "texto", t: "b" }, { tipo: "texto", t: "c" }]);
    let conectado = true;
    const enviar = vi.fn((e: Evento) => { if (e.tipo === "acao") conectado = false; });
    expect(await consumirTurno(g, enviar, () => conectado)).toBe(RESULTADO);
    expect(estado.produzidos).toBe(4);
  });

  it("um erro depois de uma escrita sem ninguém ouvindo continua chegando à rota", async () => {
    const falha = new Error("caiu");
    const { g } = gerador([ACAO, { tipo: "texto", t: "b" }], falha);
    await expect(consumirTurno(g, () => {}, () => false)).rejects.toBe(falha);
  });
});
