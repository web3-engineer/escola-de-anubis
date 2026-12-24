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

it("a primeira visita ao Templo passa pelas boas-vindas, e a segunda não", async () => {
  expect(destino(await pedir("/templo"))).toBe("/inicio");
  const inicio = await pedir("/inicio");
  expect(destino(inicio)).toBeNull();
  expect(inicio.cookies.get("escola-guia")?.value).toBe("1");
  expect(destino(await pedir("/templo", { cookie: "escola-guia=1" }))).toBeNull();
});

it("a busca antecipada não desvia nem conta como visita", async () => {
  for (const c of ["next-router-prefetch", "next-router-segment-prefetch"]) {
    expect(destino(await pedir("/templo", { [c]: "1" }))).toBeNull();
    expect((await pedir("/inicio", { [c]: "1" })).cookies.has("escola-guia")).toBe(false);
  }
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
  expect((await pedir("/api/ressonancia")).status).toBe(401);
  sessao.sub = "u1";
});
