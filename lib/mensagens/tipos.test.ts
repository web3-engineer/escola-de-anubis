import { expect, it } from "vitest";
import { comLinks, erroDeEnvio, juntar, porDia, type Mensagem } from "./tipos";

const m = (id: string, criada_em: string, texto = id): Mensagem => ({ id, conversa_id: "c", autor: "a", texto, criada_em });

it("junta o que veio com a página ao que chegou ao vivo, sem repetir e em ordem", () => {
  const r = juntar([m("1", "2026-12-24T10:00:00+00:00"), m("3", "2026-12-24T12:00:00Z")], [m("3", "2026-12-24T12:00:00Z"), m("2", "2026-12-24T08:00:00-03:00")]);
  expect(r.map((x) => x.id)).toEqual(["1", "2", "3"]);
});

it("separa por dia no fuso da pessoa, com Hoje e Ontem", () => {
  const g = porDia([m("1", "2026-12-20T15:00:00Z"), m("2", "2026-12-24T01:00:00Z"), m("3", "2026-12-24T04:00:00Z")], new Date("2026-12-24T15:00:00Z"), "America/Sao_Paulo");
  expect(g.map((x) => [x.rotulo, x.mensagens.length])).toEqual([["20 de dezembro", 1], ["Ontem", 1], ["Hoje", 1]]);
});

it("só endereço http(s) vira link, sem levar a pontuação junto", () => {
  expect(comLinks("veja https://exemplo.com/a, ou javascript:alert(1)")).toEqual([{ texto: "veja " }, { texto: "https://exemplo.com/a", href: "https://exemplo.com/a" }, { texto: ", ou javascript:alert(1)" }]);
});

it("erro desconhecido do banco não vaza para a tela", () => {
  expect(erroDeEnvio("duplicate key value violates")).toBe("A mensagem não foi. Tente de novo.");
  expect(erroDeEnvio("aguardando")).toContain("aceitar");
});
