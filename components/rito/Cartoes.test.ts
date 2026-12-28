// @vitest-environment jsdom
import { act, createElement as h } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { abrirTela } from "@/test/tela";

const acoes = { validarConvite: vi.fn(), criarCredencial: vi.fn(), salvarNascimento: vi.fn() };
vi.mock("@/app/rito/acoes", () => ({
  validarConvite: (...a: unknown[]) => acoes.validarConvite(...a),
  criarCredencial: (...a: unknown[]) => acoes.criarCredencial(...a),
  salvarNascimento: (...a: unknown[]) => acoes.salvarNascimento(...a),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }), usePathname: () => "/rito/nascimento", unstable_rethrow: () => {} }));
const cena = vi.hoisted(() => ({ aoFim: () => {} }));
vi.mock("@/lib/ceu/cena", () => ({ iniciarCeu: (o: { aoFim: () => void }) => { cena.aoFim = o.aoFim; return () => {}; } }));

import { fecharCeu } from "@/lib/ceu/palco";
import { MARCO } from "@/lib/rito/cena";
import { alvoAtual, TOTAL } from "@/lib/rito/mandala";
import { cruzarLimiar } from "@/lib/rito/limiar";
import { Cartao } from "./Cartao";
import { PalcoCeu } from "./PalcoCeu";
import { RitoConvite } from "./RitoConvite";
import { RitoCredencial } from "./RitoCredencial";
import { RitoNascimento } from "./RitoNascimento";

let t: ReturnType<typeof abrirTela>;
beforeEach(() => Object.values(acoes).forEach((f) => f.mockReset().mockResolvedValue({})));
afterEach(() => {
  t.fechar();
  vi.useRealTimers();
});

describe("convite", () => {
  const enviado = () => Object.fromEntries(acoes.validarConvite.mock.calls[0]![1]);
  it("quem chega num link vê o limiar; depois, só a idade e os princípios, e o código vai junto", async () => {
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "ANUBIS-X" }));
    expect(t.el.textContent).toContain("Alguém da casa abriu a porta");
    await t.tocar(/Iniciar meus estudos/);
    expect(t.titulo()).toBe("Você tem 18 anos ou mais?");
    await t.tocar(/Sim, eu tenho/);
    expect(t.titulo()).toBe("Os princípios da casa");
    expect(t.el.textContent).toContain("Ninguém aqui promete cura");
    expect(acoes.validarConvite).not.toHaveBeenCalled();
    await t.tocar(/Eu aceito/);
    expect(enviado()).toEqual({ codigo: "ANUBIS-X", maior18: "on", termos: "on" });
  });
  it("porta fechada e sem link: pede o código antes, e não segue sem ele", async () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "" }));
    expect(t.titulo()).toBe("Quem abriu a porta para você?");
    await t.tocar(/Continuar/);
    expect(t.alerta()).toBe("Digite o código do convite.");
    t.escrever("#codigo", "ANUBIS-Y");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Você tem 18 anos ou mais?");
  });
  it("código recusado pelo servidor: volta à pergunta do código com o motivo", async () => {
    cruzarLimiar();
    acoes.validarConvite.mockResolvedValue({ erro: "Esse convite expirou.", campo: "codigo" });
    t = abrirTela(h(RitoConvite, { portaAberta: false, codigoInicial: "ANUBIS-VELHO" }));
    await t.tocar(/Sim, eu tenho/);
    await t.tocar(/Eu aceito/);
    expect(t.titulo()).toBe("Quem abriu a porta para você?");
    expect(t.alerta()).toBe("Esse convite expirou.");
    expect(t.el.querySelector<HTMLInputElement>("#codigo")!.value).toBe("ANUBIS-VELHO");
  });
  it("com a porta aberta ninguém fala em código, e dá para voltar dos princípios à idade", async () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }));
    expect(t.el.textContent).not.toMatch(/código/i);
    expect(t.botao(/Voltar/)).toBeUndefined();
    await t.tocar(/Sim, eu tenho/);
    await t.tocar(/Voltar/);
    expect(t.titulo()).toBe("Você tem 18 anos ou mais?");
    await t.tocar(/Sim, eu tenho/);
    await t.tocar(/Eu aceito/);
    expect(enviado()).toEqual({ codigo: "", maior18: "on", termos: "on" });
  });
  it("as engrenagens se montam uma vez só, no começo", async () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }), { calmo: false });
    const nasce = () => t.el.querySelector(".totens")!.getAttribute("data-nasce");
    expect(nasce()).toBe("true");
    await t.tocar(/Sim, eu tenho/);
    expect(nasce()).toBe("false");
    await act(() => new Promise((r) => setTimeout(r, 3000)));
    await t.tocar(/Voltar/);
    expect(nasce()).toBe("false");
  });
  it("com menos movimento, o totem já está inteiro", () => {
    cruzarLimiar();
    t = abrirTela(h(RitoConvite, { portaAberta: true, codigoInicial: "" }));
    expect(t.el.querySelector(".totens")!.getAttribute("data-nasce")).toBe("false");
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
  const escolher = (campo: string, valor: string) => act(() => {
    const select = t.el.querySelector<HTMLSelectElement>(`#nascimento-${campo}`)!;
    select.value = valor;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  });
  it("nome, dia, cidade e hora, uma por vez; sem a hora, avisa o servidor e abre o céu sem outro toque", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "", cidade } }));
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/como quer ser chamado/);
    t.escrever("#nome", "Iara");
    await t.tocar(/Continuar/);
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/Escolha o dia/);
    expect(t.el.querySelector('#nascimento-ano option[value="2999"]')).toBeNull();
    escolher("dia", "02");
    escolher("mes", "03");
    escolher("ano", "1990");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Em que cidade você nasceu?");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("A que horas você nasceu?");
    await t.tocar(/Abrir o meu céu/);
    expect(t.alerta()).toMatch(/Informe a hora/);
    await t.tocar(/Não sei a hora/);
    expect(Object.fromEntries(acoes.salvarNascimento.mock.calls[0]![1])).toEqual({ nome: "Iara", data: "1990-03-02", hora: "", semHora: "on", cidade: cidade.rotulo, lat: "-8.05", lon: "-34.9", fuso: "America/Recife" });
  });
  it("ajusta os dias disponíveis em fevereiro sem inventar uma nova data", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "Iara" } }));
    escolher("ano", "2024");
    escolher("mes", "02");
    escolher("dia", "29");
    escolher("ano", "2023");
    expect(t.el.querySelector<HTMLSelectElement>("#nascimento-dia")!.value).toBe("");
    expect(t.el.querySelector('#nascimento-dia option[value="29"]')).toBeNull();
    await t.tocar(/Continuar/);
    expect(t.alerta()).toMatch(/Escolha o dia/);
    escolher("dia", "28");
    await t.tocar(/Continuar/);
    expect(t.titulo()).toBe("Em que cidade você nasceu?");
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
  it("são quatro totens: o que foi respondido fica embaixo com a resposta no centro; voltar desce e o destrava", async () => {
    t = abrirTela(h(RitoNascimento, { inicial: { nome: "Iara Luz", data: "1990-03-02", cidade } }));
    expect(totens()).toEqual([["selado", "Aberta"], ["selado", "Iara Luz"], ["ativo", undefined], ["trancado", undefined]]);
    await t.tocar(/Continuar/);
    expect(totens()).toEqual([["selado", "Aberta"], ["selado", "Iara Luz"], ["selado", "2 de março de 1990"], ["ativo", undefined]]);
    await t.tocar(/Voltar/);
    expect(totens()).toEqual([["selado", "Aberta"], ["selado", "Iara Luz"], ["ativo", undefined], ["trancado", undefined]]);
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

describe("mandala", () => {
  it("cada letra do nome desenha mais; apagar desfaz; o Selo completa", async () => {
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
    t = abrirTela(h(Cartao, { chave: "selo", titulo: "Selo", acesas: MARCO.selo }));
    expect(alvoAtual()).toBe(TOTAL);
  });
});
