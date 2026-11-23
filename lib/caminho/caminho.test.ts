import { describe, expect, it } from "vitest";
import { lerTexto, lerVerbete } from "@/lib/biblioteca/carregar";
import { CAPITULOS } from "@/lib/desperto/capitulos";
import { caminhoCompleto, inclinacao, montarCaminho, normalizarCapitulo, podePesar, provasFeitas } from "./estado";
import { PORTAS, porta, provaExiste } from "./portas";

const t = (capitulo: number) => ({ capitulo, respostas: ["a", "b", "c"], atravessado_em: "2026-11-23T12:00:00Z" });

describe("portas", () => {
  it("há uma porta por capítulo, cada uma com 3 provas de id único e 3 perguntas", () => {
    expect(PORTAS.map((p) => p.capitulo)).toEqual(CAPITULOS.map((c) => c.n));
    for (const p of PORTAS) {
      expect(p.provas).toHaveLength(3);
      expect(new Set(p.provas.map((x) => x.id)).size).toBe(3);
      expect(p.pesagem.every((q) => q.trim().length > 0)).toBe(true);
      for (const x of p.provas) expect(x.id).toMatch(/^[a-z0-9-]{1,40}$/);
    }
  });

  it("os links de verbete e de livro apontam para conteúdo que existe", () => {
    for (const p of PORTAS)
      for (const x of p.provas) {
        if (x.onde.tipo !== "link") continue;
        const v = /^\/biblioteca\/v\/([a-z0-9-]+)$/.exec(x.onde.href);
        if (v) expect(lerVerbete(v[1]!), x.onde.href).not.toBeNull();
        const l = /^\/biblioteca\/textos\/([a-z0-9-]+)$/.exec(x.onde.href);
        if (l) expect(lerTexto(l[1]!), x.onde.href).not.toBeNull();
      }
  });

  it("provaExiste só aceita ids daquela porta", () => {
    expect(provaExiste(1, "ritual")).toBe(true);
    expect(provaExiste(2, "ritual")).toBe(false);
    expect(provaExiste(9, "ritual")).toBe(false);
    expect(porta(0)).toBeUndefined();
  });
});

describe("montarCaminho", () => {
  it("quem o rito pôs no capítulo 3 tem as duas primeiras portas vividas", () => {
    expect(montarCaminho(3, []).map((p) => p.situacao)).toEqual(["vivida", "vivida", "atual", "fechada", "fechada", "fechada", "fechada"]);
  });

  it("porta pesada fica atravessada, com a travessia junto", () => {
    const c = montarCaminho(2, [t(1)]);
    expect(c[0]).toMatchObject({ situacao: "atravessada", travessia: { capitulo: 1 } });
    expect(c[1]!.situacao).toBe("atual");
  });

  it("depois da 7ª pesagem a última porta também fica atravessada", () => {
    const todas = [1, 2, 3, 4, 5, 6, 7].map(t);
    expect(montarCaminho(7, todas).every((p) => p.situacao === "atravessada")).toBe(true);
    expect(caminhoCompleto(7, todas)).toBe(true);
    expect(caminhoCompleto(7, todas.slice(0, 6))).toBe(false);
  });

  it("travessia de porta à frente do capítulo atual não conta (capítulo escolhido de volta)", () => {
    expect(montarCaminho(2, [t(1), t(2), t(3)])[2]!.situacao).toBe("fechada");
  });

  it("capítulo ausente ou fora da faixa vira 1..7", () => {
    expect(normalizarCapitulo(null)).toBe(1);
    expect(normalizarCapitulo(0)).toBe(1);
    expect(normalizarCapitulo(12)).toBe(7);
  });
});

describe("provas e pesagem", () => {
  it("conta só ids da porta e sem repetir", () => {
    expect(provasFeitas(1, ["ritual", "ritual", "lua", "caibalion"])).toBe(2);
  });

  it("a pesagem abre com as 3 provas feitas", () => {
    expect(podePesar(1, ["ritual", "tres-horas"])).toBe(false);
    expect(podePesar(1, ["ritual", "tres-horas", "caibalion"])).toBe(true);
    expect(podePesar(8, [])).toBe(false);
  });

  it("a balança se nivela à medida que as respostas chegam", () => {
    expect(inclinacao(0)).toBe(14);
    expect(inclinacao(3)).toBe(0);
    expect(inclinacao(5)).toBe(0);
    expect(inclinacao(1)).toBeCloseTo(9.333, 2);
  });
});
