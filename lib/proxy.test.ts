// @vitest-environment node
import { NextRequest } from "next/server";
import { expect, it, vi } from "vitest";

const sessao = vi.hoisted(() => ({ sub: "u1" as string | null, renovar: false }));
vi.mock("@supabase/ssr", () => ({
  createServerClient: (_u: string, _k: string, o: { cookies: { setAll: (l: unknown[]) => void } }) => ({
    auth: { getClaims: async () => {
      if (sessao.renovar) o.cookies.setAll([{ name: "sessao", value: "nova", options: { path: "/" } }]);
      return { data: sessao.sub ? { claims: { sub: sessao.sub } } : null };
    } },
  }),
}));
import { proxy } from "@/proxy";

const pedir = (caminho: string, cabecalhos: Record<string, string> = {}) => proxy(new NextRequest(`http://escola.test${caminho}`, { headers: cabecalhos }));
const destino = (r: Response) => r.headers.get("location")?.replace("http://escola.test", "") ?? null;

it("a primeira visita ao Templo passa pelas boas-vindas; depois de vistas, não", async () => {
  expect(destino(await pedir("/templo"))).toBe("/inicio");
  expect(destino(await pedir("/templo", { cookie: "escola-guia=1" }))).toBeNull();
});

it("pedir a página de boas-vindas não a dá por vista: o menu a busca sozinho, por antecipação", async () => {
  const r = await pedir("/inicio");
  expect([destino(r), r.cookies.has("escola-guia")]).toEqual([null, false]);
});

it("o desvio não perde a sessão que acabou de ser renovada", async () => {
  sessao.renovar = true;
  expect((await pedir("/templo")).cookies.get("sessao")?.value).toBe("nova");
  sessao.renovar = false;
});

it("quem não entrou volta ao Portal, sem marcar a visita", async () => {
  sessao.sub = null;
  const r = await pedir("/inicio");
  expect([destino(r), r.cookies.has("escola-guia")]).toEqual(["/", false]);
  expect((await pedir("/api/voz/kybalion/I-1")).status).toBe(401);
  sessao.sub = "u1";
});

it("quem veio pelo link de um livro sai do rito direto para ele, uma vez só", async () => {
  const r = await pedir("/templo", { cookie: "escola-livro=kybalion" });
  expect(destino(r)).toBe("/biblioteca/textos/kybalion");
  expect(r.cookies.get("escola-livro")?.value).toBe("");
  expect(destino(await pedir("/templo", { cookie: "escola-livro=kybalion; escola-guia=1" }))).toBe("/biblioteca/textos/kybalion");
  for (const v of ["..%2Fadmin", "https://x.y", ""]) expect(destino(await pedir("/templo", { cookie: `escola-guia=1; escola-livro=${v}` }))).toBeNull();
});


it("o link da escuta exige entrada e volta à experiência após o login", async () => {
  sessao.sub = null;
  const entrada = await pedir("/templo/escuta");
  expect(destino(entrada)).toBe("/");
  expect(entrada.cookies.get("escuta-esperando")?.value).toBe("1");
  sessao.sub = "u1";
  const volta = await pedir("/templo", { cookie: "escuta-esperando=1" });
  expect(destino(volta)).toBe("/templo/escuta");
  expect(volta.cookies.get("escuta-esperando")?.value).toBe("");
  expect(destino(await pedir("/templo/escuta"))).toBeNull();
});
