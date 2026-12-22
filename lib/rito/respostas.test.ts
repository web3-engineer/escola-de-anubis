import { beforeEach, expect, it, vi } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { assinaturaDasPerguntas, PERGUNTAS_PADRAO } from "@/lib/desperto/perguntas";

const sessao = vi.fn();
const ler = vi.fn();
const gravar = vi.fn();
const avisar = vi.fn();
vi.mock("next/navigation", () => ({ redirect: (p: string) => { throw new Error(`redirect:${p}`); } }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/sessao", () => ({ obterSessao: () => sessao() }));
vi.mock("@/lib/supabase/servidor", () => ({ criarClienteServidor: vi.fn() }));
vi.mock("@/lib/desperto/perguntas.servidor", () => ({ lerPerguntas: () => ler() }));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }), insert: avisar }) }),
}));
import { salvarRespostas } from "@/app/rito/acoes";

const mapa = calcularMapa({ data: "1990-03-02", hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" });
const supabase = {
  from: () => ({
    select: () => ({ eq: () => ({ single: async () => ({ data: { dados: mapa } }) }) }),
    update: (v: unknown) => ({ eq: async () => gravar(v) }),
  }),
};
const naEtapa = (rito_etapa: string) => sessao.mockResolvedValue({ supabase, user: { id: "u1" }, perfil: { rito_etapa, codinome: "ankh" } });
const certa = assinaturaDasPerguntas(PERGUNTAS_PADRAO);
beforeEach(() => {
  ler.mockReset().mockResolvedValue(PERGUNTAS_PADRAO);
  gravar.mockReset().mockResolvedValue({ error: null });
  avisar.mockReset().mockResolvedValue({ error: null });
  naEtapa("perguntas");
});

it("respostas válidas: completa o rito, deixa o aviso da frase e segue para o Selo", async () => {
  await expect(salvarRespostas([1, 1, 1], certa)).rejects.toThrow("redirect:/rito/selo");
  expect(gravar).toHaveBeenCalledWith(expect.objectContaining({ rito_etapa: "completo", respostas_desperto: [1, 1, 1] }));
  expect(avisar).toHaveBeenCalledWith(expect.objectContaining({ user_id: "u1", tipo: "conta", href: "/conta#frase" }));
});
it("fora da etapa não regrava o capítulo de quem já completou", async () => {
  naEtapa("completo");
  await expect(salvarRespostas([1, 1, 1], certa)).rejects.toThrow("redirect:");
  expect(gravar).not.toHaveBeenCalled();
});
it("perguntas trocadas no meio ou respostas inválidas: não grava", async () => {
  expect(await salvarRespostas([1, 1, 1], "velha")).toMatchObject({ mudaram: true });
  for (const r of [[1, 1], [1, 1, 9], [1, 1, -1], [1, 1, 0.5], "111" as unknown as number[]]) expect((await salvarRespostas(r, certa)).erro).toBe("Responda a todas as perguntas.");
  expect(gravar).not.toHaveBeenCalled();
});
it("banco fora ao ler as perguntas: falha para tentar de novo, sem dizer que elas mudaram", async () => {
  ler.mockRejectedValue(new Error("banco"));
  await expect(salvarRespostas([1, 1, 1], certa)).rejects.toThrow("banco");
});
