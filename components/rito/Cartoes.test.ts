// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const acoes = { validarConvite: vi.fn(), criarCredencial: vi.fn(), salvarNascimento: vi.fn(), salvarRespostas: vi.fn() };
vi.mock("@/app/rito/acoes", () => ({
  validarConvite: (...a: unknown[]) => acoes.validarConvite(...a),
  criarCredencial: (...a: unknown[]) => acoes.criarCredencial(...a),
  salvarNascimento: (...a: unknown[]) => acoes.salvarNascimento(...a),
  salvarRespostas: (...a: unknown[]) => acoes.salvarRespostas(...a),
}));
const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn(), replace: vi.fn() }), usePathname: () => "/rito/nascimento", unstable_rethrow: () => {} }));
const cena = vi.hoisted(() => ({ aoFim: () => {} }));
vi.mock("@/lib/ceu/cena", () => ({ iniciarCeu: (o: { aoFim: () => void }) => { cena.aoFim = o.aoFim; return () => {}; } }));

import { fecharCeu } from "@/lib/ceu/palco";
import { PERGUNTAS_PADRAO } from "@/lib/desperto/perguntas";
import { roda } from "@/lib/rito/cena";
import { alvoAtual, TOTAL } from "@/lib/rito/mandala";
import { cruzarLimiar } from "@/lib/rito/limiar";
import { PalcoCeu } from "./PalcoCeu";
import { RitoConvite } from "./RitoConvite";
import { RitoCredencial } from "./RitoCredencial";
import { RitoNascimento } from "./RitoNascimento";
import { RitoPerguntas } from "./RitoPerguntas";

let t: ReturnType<typeof abrirTela>;
beforeEach(() => Object.values(acoes).forEach((f) => f.mockReset().mockResolvedValue({})));
afterEach(() => {
  t.fechar();
  vi.useRealTimers();
});

describe("convite", () => {
  it("quem chega num link vê o limiar; depois, só 18 anos e princípios, e o código vai junto", async () => {
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "ANUBIS-X" }));
    expect(t.el.textContent).toContain("Alguém da casa abriu a porta");
    await t.tocar(/Iniciar meus estudos/);
    expect(t.titulo()).toBe("Antes de atravessar");
    expect(t.el.querySelector("#codigo")).toBeNull();
    for (const c of t.el.querySelectorAll<HTMLInputElement>("input[type=checkbox]")) act(() => c.click());
    await t.tocar(/Atravessar/);
    expect(Object.fromEntries(acoes.validarConvite.mock.calls[0]![1])).toEqual({ codigo: "ANUBIS-X", maior18: "on", termos: "on" });
  });
  it("porta fechada e sem link: pede o código antes, e não segue sem ele", async () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "" }));
    expect(t.titulo()).toBe("Quem abriu a porta para você?");
    await t.tocar(/Continuar/);
    expect(t.alerta()).toBe("Digite o código do convite.");
    t.escrever("#codigo", "ANUBIS-Y");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Antes de atravessar");
  });
  it("código recusado pelo servidor: volta ao cartão do código com o motivo", async () => {
    cruzarLimiar();
    acoes.validarConvite.mockResolvedValue({ erro: "Esse convite expirou.", campo: "codigo" });
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "ANUBIS-VELHO" }));
    await t.tocar(/Atravessar/);
    expect(t.titulo()).toBe("Quem abriu a porta para você?");
    expect(t.alerta()).toBe("Esse convite expirou.");
    expect(t.el.querySelector<HTMLInputElement>("#codigo")!.value).toBe("ANUBIS-VELHO");
  });
});

describe("o termo chega aos poucos", () => {
  const fechado = (texto: RegExp) => [...t.el.querySelectorAll("[inert]")].some((e) => texto.test(e.textContent ?? ""));
  const caixas = () => [...t.el.querySelectorAll<HTMLInputElement>("input[type=checkbox]")];

  it("primeiro a idade; depois os princípios; por fim a porta", async () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }), { calmo: false });
    expect(fechado(/Ninguém aqui promete cura/)).toBe(true);
    expect(fechado(/Atravessar/)).toBe(true);
    act(() => caixas()[0]!.click());
    expect(fechado(/Ninguém aqui promete cura/)).toBe(false);
    expect(fechado(/Atravessar/)).toBe(true);
    act(() => caixas()[1]!.click());
    expect(fechado(/Atravessar/)).toBe(false);
    await t.tocar(/Atravessar/);
    expect(Object.fromEntries(acoes.validarConvite.mock.calls[0]![1])).toEqual({ codigo: "", maior18: "on", termos: "on" });
  });
  it("o cartão já nasce com o título e a pergunta da idade, sem espera", () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }), { calmo: false });
    expect(t.el.querySelector(".cartao-nasce h1")?.textContent).toBe("Antes de atravessar");
    expect(caixas()[0]!.closest(".brota")).toBeNull();
  });
  it("desmarcar não esconde o que já apareceu", () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }), { calmo: false });
    act(() => caixas()[0]!.click());
    act(() => caixas()[0]!.click());
    expect(fechado(/Ninguém aqui promete cura/)).toBe(false);
  });
  it("com menos movimento, tudo já está à vista; e com a porta aberta ninguém fala em código", () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }));
    expect(t.el.querySelector("[inert]")).toBeNull();
    expect(t.el.textContent).not.toMatch(/código/i);
  });
});

describe("credencial", () => {
  const ateSenha = async () => {
    t = abrirTela(h(RitoCredencial));
    t.escrever("#nome", "Iara Luz");
    await t.tocar(/Continuar/);
  };
  it("um campo por vez, conferido na hora", async () => {
    t = abrirTela(h(RitoCredencial));
    t.escrever("#nome", "a");
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/pelo menos 3/);
    expect(t.el.querySelector("#senha")).toBeNull();
  });
  it("nome já usado: volta ao nome e, ao trocar, a senha digitada continua lá", async () => {
    acoes.criarCredencial.mockResolvedValue({ erro: "Esse nome já tem dono na Escola.", campo: "nome" });
    await ateSenha();
    t.escrever("#senha", "segredo-123");
    t.escrever("#repetir", "segredo-123");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Como quer ser chamado na Escola?");
    expect(t.alerta()).toMatch(/já tem dono/);
    t.escrever("#nome", "outro");
    await t.tocar(/Continuar/);
    expect(t.el.querySelector<HTMLInputElement>("#senha")!.value).toBe("segredo-123");
  });
  it("o nome vai como a pessoa escreveu, junto com a senha", async () => {
    await ateSenha();
    t.escrever("#senha", "segredo-123");
    t.escrever("#repetir", "segredo-123");
    await t.tocar(/Continuar/);
    expect(Object.fromEntries(acoes.criarCredencial.mock.calls[0]![1])).toEqual({ nome: "Iara Luz", senha: "segredo-123", repetir: "segredo-123" });
  });
  it("rede caiu: diz e deixa tentar de novo", async () => {
    acoes.criarCredencial.mockRejectedValue(new Error("Failed to fetch"));
    await ateSenha();
    t.escrever("#senha", "segredo-123");
    t.escrever("#repetir", "segredo-123");
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/Não consegui falar com a Escola/);
    expect(t.botao(/Continuar/)!.disabled).toBe(false);
  });
});

describe("nascimento", () => {
  const cidade = { rotulo: "Recife, Pernambuco, Brasil", lat: -8.05, lon: -34.9, fuso: "America/Recife" };
  it("nome, dia, cidade e hora, uma por vez; sem a hora, avisa o servidor e abre o céu sem outro toque", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "", cidade } }));
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/como quer ser chamado/);
    t.escrever("#nome", "Iara");
    await t.tocar(/Continuar/);
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/Escolha o dia/);
    t.escrever("#data", "2999-01-01");
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/Confira a data/);
    t.escrever("#data", "1990-03-02");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Em que cidade você nasceu?");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("A que horas você nasceu?");
    await t.tocar(/Abrir o meu céu/);
    expect(t.alerta()).toMatch(/Informe a hora/);
    await t.tocar(/Não sei a hora/);
    expect(Object.fromEntries(acoes.salvarNascimento.mock.calls[0]![1])).toEqual({ nome: "Iara", data: "1990-03-02", hora: "", semHora: "on", cidade: cidade.rotulo, lat: "-8.05", lon: "-34.9", fuso: "America/Recife" });
  });
  it("quem já disse o nome não o diz de novo: começa pelo dia, sem voltar, e o nome segue junto", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "Iara Luz", data: "1990-03-02", hora: "14:30", cidade } }));
    expect(t.titulo()).toBe("Em que dia você nasceu?");
    expect(t.botao(/Voltar/)).toBeUndefined();
    await t.tocar(/Continuar/);
    await t.tocar(/Continuar/);
    await t.tocar(/Abrir o meu céu/);
    expect((acoes.salvarNascimento.mock.calls[0]![1] as FormData).get("nome")).toBe("Iara Luz");
  });
  it("quem já tem hora guardada não a perde ao corrigir outro dado", async () => {
    t = abrirTela(h(RitoNascimento, { refazer: true, inicial: { nome: "Iara", data: "1990-03-02", hora: "14:30", cidade } }));
    for (let i = 0; i < 3; i++) await t.tocar(/Continuar/);
    await t.tocar(/Redesenhar meu Selo/);
    const f = acoes.salvarNascimento.mock.calls[0]![1] as FormData;
    expect([f.get("hora"), f.get("semHora")]).toEqual(["14:30", null]);
  });

  const totens = () => [...t.el.querySelectorAll(".totem")].map((e) => [e.getAttribute("data-estado"), e.querySelector(".totem-selado strong")?.textContent]);
  it("são três totens: o que foi respondido fica embaixo com a resposta no centro; voltar desce e o destrava", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "Iara Luz", data: "1990-03-02", cidade } }));
    expect(totens()).toEqual([["selado", "Iara Luz"], ["ativo", undefined], ["trancado", undefined]]);
    await t.tocar(/Continuar/);
    expect(totens()).toEqual([["selado", "Iara Luz"], ["selado", "2 de março de 1990"], ["ativo", undefined]]);
    await t.tocar(/Voltar/);
    expect(totens()).toEqual([["selado", "Iara Luz"], ["ativo", undefined], ["trancado", undefined]]);
  });
  it("sem cidade escolhida na lista não se passa à hora", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "Iara Luz", data: "1990-03-02" } }));
    await t.tocar(/Continuar/);
    await t.tocar(/Continuar/);
    expect(t.alerta()).toBe("Escolha a cidade na lista.");
    expect(t.el.querySelector("#hora")).toBeNull();
  });

  describe("com o céu em cena", () => {
    const inicial = { nome: "Iara", data: "1990-03-02", hora: "14:30", cidade };
    const ceu = () => document.querySelector(".ceu-cena");
    const ateAHora = async (refazer: boolean) => {
      t = abrirTela(h("main", null, h(RitoNascimento, { refazer, inicial }), h(PalcoCeu)), { calmo: false });
      // Chega com o totem do nome recém-selado e sobe ao seguinte.
      if (!refazer) expect(t.titulo()).toBeUndefined();
      await act(() => new Promise((r) => setTimeout(r, 500)));
      while (t.titulo() !== "A que horas você nasceu?") {
        await t.tocar(/Continuar/);
        await act(() => new Promise((r) => setTimeout(r, 900)));
      }
    };
    /** Os totens se acendem de baixo para cima antes de o portal abrir. */
    const selar = () => act(() => new Promise((r) => setTimeout(r, 1300)));
    afterEach(() => act(() => fecharCeu()));
    it("a cidade abre o céu e já envia; o botão não fala em desenhar nada", async () => {
      acoes.salvarNascimento.mockReturnValue(new Promise(() => {}));
      await ateAHora(false);
      await t.tocar(/Abrir o meu céu/);
      expect(t.el.querySelector(".totens")!.getAttribute("data-fechando")).toBe("true");
      await selar();
      expect(ceu()!.textContent).toContain("O céu de Recife");
      expect(t.el.textContent).not.toContain("Desenhando");
      expect(acoes.salvarNascimento).toHaveBeenCalledTimes(1);
    });
    it("se o servidor recusa, o céu sai e o cartão volta com o motivo", async () => {
      acoes.salvarNascimento.mockResolvedValue({ erro: "Confira a cidade." });
      await ateAHora(false);
      await t.tocar(/Abrir o meu céu/);
      expect(t.el.querySelector(".totens")!.getAttribute("data-fechando")).toBe("true");
      await selar();
      expect(ceu()).toBeNull();
      expect(t.alerta()).toBe("Confira a cidade.");
    });
    it("quem refaz os dados vê a cena inteira antes de sair do rito", async () => {
      await ateAHora(true);
      await t.tocar(/Redesenhar meu Selo/);
      await selar();
      expect(acoes.salvarNascimento).not.toHaveBeenCalled();
      await act(async () => {
        await vi.dynamicImportSettled();
        cena.aoFim();
      });
      expect(acoes.salvarNascimento).toHaveBeenCalledTimes(1);
    });
  });
});

describe("perguntas", () => {
  const responder = async (texto: RegExp) => {
    await t.tocar(texto);
    act(() => vi.advanceTimersByTime(500));
  };
  const responderTodas = async () => {
    await responder(/Descobrir o que eu vim/);
    await responder(/Solve et coagula/);
    await responder(/Verdadeira Vontade/);
  };
  it("tocar na resposta leva à próxima, acende a roda e, no fim, revela", async () => {
    vi.useFakeTimers();
    t = abrirTela(h(RitoPerguntas, { perguntas: PERGUNTAS_PADRAO }));
    const antes = roda.acesas;
    expect(t.titulo()).toBe(PERGUNTAS_PADRAO[0]!.texto);
    await responderTodas();
    expect(t.titulo()).toBe("O seu céu está pronto");
    expect(roda.acesas).toBeGreaterThan(antes);
    expect(acoes.salvarRespostas).not.toHaveBeenCalled();
    await t.tocar(/Revelar meu Selo/);
    expect(acoes.salvarRespostas).toHaveBeenCalledWith([3, 2, 2], expect.any(String));
  });
  it("tocar duas vezes na mesma pergunta não pula a seguinte", async () => {
    vi.useFakeTimers();
    t = abrirTela(h(RitoPerguntas, { perguntas: PERGUNTAS_PADRAO }));
    await t.tocar(/Entender os sinais/);
    await t.tocar(/Encarar algo/);
    act(() => vi.advanceTimersByTime(2000));
    expect(t.titulo()).toBe(PERGUNTAS_PADRAO[1]!.texto);
  });
  it("perguntas mudaram no admin: recomeça nas novas e diz por quê", async () => {
    vi.useFakeTimers();
    acoes.salvarRespostas.mockResolvedValue({ mudaram: true, erro: "As perguntas mudaram agora há pouco. Responda às novas." });
    t = abrirTela(h(RitoPerguntas, { perguntas: PERGUNTAS_PADRAO }));
    await responderTodas();
    await t.tocar(/Revelar meu Selo/);
    expect(refresh).toHaveBeenCalled();
    t.remontar(h(RitoPerguntas, { perguntas: [...PERGUNTAS_PADRAO].reverse() }));
    expect(t.titulo()).toBe(PERGUNTAS_PADRAO[2]!.texto);
    expect(t.el.textContent).toContain("As perguntas mudaram");
  });
  it("prévia do admin: não grava, só fecha", async () => {
    vi.useFakeTimers();
    const fechar = vi.fn();
    t = abrirTela(h(RitoPerguntas, { perguntas: PERGUNTAS_PADRAO, previa: fechar }));
    await responderTodas();
    await t.tocar(/Fechar a prévia/);
    expect(fechar).toHaveBeenCalled();
    expect(acoes.salvarRespostas).not.toHaveBeenCalled();
  });
});

describe("mandala", () => {
  it("cada letra do nome desenha mais; apagar desfaz; responder tudo completa", async () => {
    vi.useFakeTimers();
    t = abrirTela(h(RitoCredencial));
    const vazia = alvoAtual();
    t.escrever("#nome", "Ia");
    const duas = alvoAtual();
    t.escrever("#nome", "Iara");
    expect(duas).toBeGreaterThan(vazia);
    expect(alvoAtual()).toBeGreaterThan(duas);
    t.escrever("#nome", "");
    expect(alvoAtual()).toBe(vazia);
    t.fechar();
    t = abrirTela(h(RitoPerguntas, { perguntas: PERGUNTAS_PADRAO }));
    for (const r of [/Descobrir o que eu vim/, /Solve et coagula/, /Verdadeira Vontade/]) {
      await t.tocar(r);
      act(() => vi.advanceTimersByTime(500));
    }
    expect(alvoAtual()).toBe(TOTAL);
  });
});
