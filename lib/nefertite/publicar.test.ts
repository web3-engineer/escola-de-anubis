import { beforeEach, expect, it, vi } from "vitest";

const ADM = "11111111-1111-4111-8111-111111111111", ELA = "22222222-2222-4222-8222-222222222222", MIDIA = "33333333-3333-4333-8333-333333333333";
vi.mock("server-only", () => ({}));
const mover = vi.fn(async () => {});
vi.mock("@/lib/midia/disco", () => ({ moverMidia: mover }));

/** Um banco de mentira que só anota o que foi pedido. `falha`: a tabela.ação que dá erro. */
let falha = "", ela: { id: string; suspenso: boolean } | null, soltas: unknown[], feito: string[];
const pedido = (tabela: string) => {
  let acao = "select";
  const r = () => ({ data: tabela === "profiles" ? ela : tabela === "midias" && acao === "select" ? soltas : { id: "post" }, error: `${tabela}.${acao}` === falha ? { message: "x" } : null });
  const c: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve(r()).then(ok) };
  for (const m of ["select", "eq", "in", "single", "maybeSingle"]) c[m] = () => c;
  for (const m of ["insert", "update", "delete"]) c[m] = (v?: unknown) => { acao = m; feito.push(`${tabela}.${m}${v ? ` ${JSON.stringify(v)}` : ""}`); return c; };
  return c;
};
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ from: pedido, storage: { from: () => ({ move: async (a: string, b: string) => { feito.push(`mover ${a} ${b}`); return { error: falha === "foto" ? { message: "x" } : null }; }, remove: async (p: string[]) => { feito.push(`apagar ${p}`); return {}; } }) } }),
}));
const { publicarComoNefertite } = await import("./publicar");
beforeEach(() => { falha = ""; ela = { id: ELA, suspenso: false }; soltas = [{ id: MIDIA, post_images: [], stories: [], lives: [] }]; feito = []; mover.mockClear(); vi.spyOn(console, "error").mockImplementation(() => {}); });
const com = (...anexos: ({ foto: string; proporcao: number } | { midia: string })[]) => ({ tipo: "momento" as const, texto: "Eu cheguei.", anexos });

it("a foto e o vídeo do ADM passam para a pasta dela antes de entrar na publicação", async () => {
  expect(await publicarComoNefertite(ADM, com({ foto: `${ADM}/a.jpg`, proporcao: 1 }, { midia: MIDIA }))).toEqual({ id: "post" });
  expect(feito[0]).toContain(`"autor":"${ELA}"`);
  expect(feito).toContain(`mover ${ADM}/a.jpg ${ELA}/a.jpg`);
  expect(mover).toHaveBeenCalledWith(ADM, ELA, MIDIA);
  expect(feito.at(-1)).toContain(`"path":"${ELA}/a.jpg"`);
  expect(feito.at(-1)).not.toContain(`"path":"${ADM}`);
});
it("vídeo que já está em outro lugar, ou de outra pessoa, não entra", async () => {
  soltas = [{ id: MIDIA, post_images: [{ id: 1 }], stories: [], lives: [] }];
  expect(await publicarComoNefertite(ADM, com({ midia: MIDIA }))).toHaveProperty("erro");
  soltas = [];
  expect(await publicarComoNefertite(ADM, com({ midia: MIDIA }))).toHaveProperty("erro");
  expect(feito).toEqual([]);
});
it("se um anexo falha, a publicação pela metade some", async () => {
  falha = "post_images.insert";
  expect(await publicarComoNefertite(ADM, com({ foto: `${ADM}/a.jpg`, proporcao: 1 }))).toHaveProperty("erro");
  expect(feito.slice(-2)).toEqual(["posts.delete", `apagar ${ELA}/a.jpg`]);
});
it("se o banco não passa o vídeo para ela, a pasta volta para o ADM", async () => {
  falha = "midias.update";
  expect(await publicarComoNefertite(ADM, com({ midia: MIDIA }))).toHaveProperty("erro");
  expect(mover).toHaveBeenLastCalledWith(ELA, ADM, MIDIA);
});
it("sem conta, ou suspensa, nada é publicado", async () => {
  ela = null;
  expect(await publicarComoNefertite(ADM, com())).toHaveProperty("erro");
  ela = { id: ELA, suspenso: true };
  expect(await publicarComoNefertite(ADM, com())).toHaveProperty("erro");
  expect(feito).toEqual([]);
});
