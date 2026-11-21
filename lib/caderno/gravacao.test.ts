import { describe, expect, it } from "vitest";
import { decidirGravacao, marcaDeConflito } from "./gravacao";

const SALVA = { texto: "velho", atualizado_em: "2026-11-21T10:00:00.000Z" };

describe("decidirGravacao", () => {
  it("página nova com texto é inserida; nova vazia não vira linha", () => {
    expect(decidirGravacao(null, { texto: "oi", saindo: false, rascunhoDe: null })).toBe("inserir");
    expect(decidirGravacao(null, { texto: "  ", saindo: true, rascunhoDe: null })).toBe("nada");
    expect(decidirGravacao(null, { texto: "", saindo: false, rascunhoDe: null })).toBe("nada");
  });
  it("página salva esvaziada: fica enquanto aberta, sai quando o membro sai dela", () => {
    expect(decidirGravacao(SALVA, { texto: "", saindo: false, rascunhoDe: null })).toBe("atualizar");
    expect(decidirGravacao(SALVA, { texto: " \n", saindo: true, rascunhoDe: null })).toBe("remover");
  });
  it("gravação comum atualiza", () => {
    expect(decidirGravacao(SALVA, { texto: "novo", saindo: true, rascunhoDe: null })).toBe("atualizar");
  });
  it("rascunho de versão já superada vira cópia; rascunho em dia atualiza", () => {
    expect(decidirGravacao(SALVA, { texto: "offline", saindo: false, rascunhoDe: "2026-11-21T09:00:00.000Z" })).toBe("copiar");
    expect(decidirGravacao(SALVA, { texto: "offline", saindo: false, rascunhoDe: "2026-11-21T10:00:00.000Z" })).toBe("atualizar");
  });
  it("rascunho igual ao que já está salvo não faz nada", () => {
    expect(decidirGravacao(SALVA, { texto: "velho", saindo: false, rascunhoDe: "2026-11-21T09:00:00.000Z" })).toBe("nada");
  });
  it("rascunho de página que sumiu do servidor é inserido de novo", () => {
    expect(decidirGravacao(null, { texto: "offline", saindo: false, rascunhoDe: "2026-11-21T09:00:00.000Z" })).toBe("inserir");
  });
});

describe("marcaDeConflito", () => {
  it("depois de uma falha, a página salva leva a versão conhecida (o texto pendente é um rascunho)", () => {
    expect(marcaDeConflito({ salva: true, falhou: true, conhecida: "2026-11-21T10:00:00.000Z" })).toBe("2026-11-21T10:00:00.000Z");
  });
  it("gravação comum, ou página nunca salva, não leva marca", () => {
    expect(marcaDeConflito({ salva: true, falhou: false, conhecida: "2026-11-21T10:00:00.000Z" })).toBeNull();
    expect(marcaDeConflito({ salva: false, falhou: true, conhecida: null })).toBeNull();
  });
});

