import { expect, test } from "vitest";
import { filaDe, primeiroNovo, type NaRoda } from "./tipos";

const p = (id: string, novos: number): NaRoda => ({ id, nome_exibicao: id, avatar_url: null, novos, total: 2 });
const roda = [p("eu", 0), p("a", 1), p("b", 2), p("c", 0), p("d", 0)];
const ids = (l: NaRoda[]) => l.map((x) => x.id);

test("abrindo uma novidade, a fila segue só pelas novidades", () => expect(ids(filaDe(roda, "a", "eu"))).toEqual(["a", "b"]));
test("revendo, segue por quem vem depois", () => expect(ids(filaDe(roda, "c", "eu"))).toEqual(["c", "d"]));
test("o meu fica sozinho; quem não tem story não abre", () => { expect(ids(filaDe(roda, "eu", "eu"))).toEqual(["eu"]); expect(filaDe(roda, "z", "eu")).toEqual([]); });
test("começa no primeiro que falta ver", () => { expect(primeiroNovo([{ visto: true }, { visto: false }])).toBe(1); expect(primeiroNovo([{ visto: true }])).toBe(0); });
