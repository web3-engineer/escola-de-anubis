import { describe, expect, it } from "vitest";
import { decidirAvisos, emSilencio, horaPermitida, type EntradaDecisao } from "./decidir";

describe("emSilencio", () => {
  it("a janela pode cruzar a meia-noite", () => {
    for (const h of ["22:00", "23:30", "00:00", "07:59"]) expect(emSilencio(h, "22:00", "08:00")).toBe(true);
    for (const h of ["08:00", "12:00", "21:59"]) expect(emSilencio(h, "22:00", "08:00")).toBe(false);
  });

  it("janela dentro do mesmo dia", () => {
    expect(emSilencio("03:00", "01:00", "05:00")).toBe(true);
    expect(emSilencio("05:00", "01:00", "05:00")).toBe(false);
  });

  it("aceita horas do banco com segundos", () => {
    expect(emSilencio("23:00:00", "22:00:00", "08:00:00")).toBe(true);
  });
});

describe("horaPermitida", () => {
  it("recusa lembrete dentro do silêncio", () => {
    expect(horaPermitida("07:30", "22:00", "08:00")).toBe(false);
    expect(horaPermitida("09:00", "22:00", "08:00")).toBe(true);
  });
});

const base: EntradaDecisao = {
  agora: new Date("2026-11-19T12:00:00Z"), // 09:00 em São Paulo
  prefs: { lembreteAtivo: true, lembreteHora: "09:00", silencioInicio: "22:00", silencioFim: "08:00", ceuAtivo: true, fusoIana: "America/Sao_Paulo" },
  temTiragemHoje: false,
  temPush: true,
  jaAvisadoHoje: { ritual: false, ceu: false, pushHoje: false },
  eventoCeuHoje: null,
};

describe("decidirAvisos", () => {
  it("às 09:00 gera o lembrete, com push", () => {
    expect(decidirAvisos(base)).toEqual([
      { tipo: "ritual", titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href: "/ritual", push: true, dia: "2026-11-19" },
    ]);
  });

  it("09:14 ainda está na janela; 09:15 não", () => {
    expect(decidirAvisos({ ...base, agora: new Date("2026-11-19T12:14:00Z") })).toHaveLength(1);
    expect(decidirAvisos({ ...base, agora: new Date("2026-11-19T12:15:00Z") })).toHaveLength(0);
  });

  it("o dia do aviso é o dia local, não o UTC", () => {
    const prefs = { ...base.prefs, lembreteHora: "23:00", silencioInicio: "00:00", silencioFim: "00:00" };
    // 23:00 em Sao Paulo = 02:00Z do dia seguinte; o aviso é do dia 18, não do 19.
    const r = decidirAvisos({ ...base, prefs, agora: new Date("2026-11-19T02:00:00Z") });
    expect(r[0]?.dia).toBe("2026-11-18");
  });

  it("já tirou a carta → nada", () => {
    expect(decidirAvisos({ ...base, temTiragemHoje: true })).toEqual([]);
  });

  it("lembrete configurado dentro do silêncio nunca sai", () => {
    const prefs = { ...base.prefs, lembreteHora: "07:30" };
    expect(decidirAvisos({ ...base, prefs, agora: new Date("2026-11-19T10:30:00Z") })).toEqual([]); // 07:30 local
  });

  it("lembreteAtivo false → nada", () => {
    expect(decidirAvisos({ ...base, prefs: { ...base.prefs, lembreteAtivo: false } })).toEqual([]);
  });

  it("já avisado hoje → nada (cron rodando de novo)", () => {
    expect(decidirAvisos({ ...base, jaAvisadoHoje: { ritual: true, ceu: false, pushHoje: true } })).toEqual([]);
  });

  it("sem inscrição de push → só caixa", () => {
    expect(decidirAvisos({ ...base, temPush: false })[0]!.push).toBe(false);
  });

  it("push já enviado hoje → caixa sem push", () => {
    expect(decidirAvisos({ ...base, jaAvisadoHoje: { ritual: false, ceu: false, pushHoje: true } })[0]!.push).toBe(false);
  });

  it("céu e ritual juntos: o push vai para o céu", () => {
    const r = decidirAvisos({ ...base, eventoCeuHoje: { tipo: "lua-cheia", texto: "Lua cheia esta noite." } });
    expect(r.map((a) => [a.tipo, a.push])).toEqual([["ceu", true], ["ritual", false]]);
    expect(r[0]!.corpo).toBe("Lua cheia esta noite.");
  });

  it("evento do céu sem ceuAtivo não sai", () => {
    const r = decidirAvisos({ ...base, prefs: { ...base.prefs, ceuAtivo: false }, eventoCeuHoje: { tipo: "lua-nova", texto: "Lua nova hoje." } });
    expect(r.map((a) => a.tipo)).toEqual(["ritual"]);
  });

  it("o texto nunca traz nome de carta nem dado do mapa", () => {
    for (const a of decidirAvisos(base)) expect(a.corpo).not.toMatch(/torre|louco|sol em|lua em/i);
  });
});
