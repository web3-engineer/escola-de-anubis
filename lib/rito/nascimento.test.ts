import { beforeEach, expect, it, vi } from "vitest";
import { calcularMapa } from "@/lib/astro/mapa";
import { portaDoCeu } from "@/lib/desperto/porta";

const sessao = vi.fn();
const gravar = vi.fn();
const guardar = vi.fn();
const avisar = vi.fn();
vi.mock("next/navigation", () => ({ redirect: (p: string) => { throw new Error(`redirect:${p}`); } }));
vi.mock("next/headers", () => ({ cookies: vi.fn() }));
vi.mock("@/lib/sessao", () => ({ obterSessao: () => sessao() }));
vi.mock("@/lib/supabase/servidor", () => ({ criarClienteServidor: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({
  criarClienteAdmin: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }), insert: avisar }) }),
}));
import { salvarNascimento } from "@/app/rito/acoes";

const nascer = { data: "1990-03-02", hora: "14:30", lat: -8.05, lon: -34.9, fusoIana: "America/Recife" };
const supabase = { from: (t: string) => ({ upsert: async (v: unknown) => guardar(t, v), update: (v: unknown) => ({ eq: async () => gravar(v) }) }) };
const naEtapa = (rito_etapa: string) => sessao.mockResolvedValue({ supabase, user: { id: "u1" }, perfil: { rito_etapa, codinome: "ankh", voz: false } });
const enviar = (troca: Record<string, string> = {}) => {
  const f = new FormData();
  for (const [k, v] of Object.entries({ nome: "Iara", data: nascer.data, hora: nascer.hora, cidade: "Recife", lat: String(nascer.lat), lon: String(nascer.lon), fuso: nascer.fusoIana, ...troca })) f.set(k, v);
  return salvarNascimento({}, f);
};
beforeEach(() => {
  gravar.mockReset().mockResolvedValue({ error: null });
  guardar.mockReset().mockResolvedValue({ error: null });
  avisar.mockReset().mockResolvedValue({ error: null });
  naEtapa("nascimento");
});

it.each(["nascimento", "perguntas"])("quem está em %s: o céu do nascimento completa o rito, dá a porta e leva ao Selo", async (etapa) => {
  naEtapa(etapa);
  await expect(enviar()).rejects.toThrow("redirect:/rito/selo");
  expect(guardar.mock.calls.map((c) => c[0])).toEqual(["birth_data", "charts"]);
  expect(gravar).toHaveBeenCalledWith({ nome_exibicao: "Iara", capitulo: portaDoCeu(calcularMapa(nascer)), rito_etapa: "completo" });
  expect(avisar).toHaveBeenCalledWith(expect.objectContaining({ user_id: "u1", tipo: "conta", href: "/conta#frase" }));
});
it("membro que corrige os dados continua na porta em que está e volta ao Selo dele", async () => {
  naEtapa("completo");
  await expect(enviar()).rejects.toThrow("redirect:/selo");
  expect(gravar).toHaveBeenCalledWith({ nome_exibicao: "Iara" });
  expect(avisar).not.toHaveBeenCalled();
});
it("se o banco falhar, ninguém segue pela metade", async () => {
  gravar.mockResolvedValue({ error: { code: "x" } });
  expect((await enviar()).erro).toMatch(/Tente de novo/);
  expect(avisar).not.toHaveBeenCalled();
});
it("dados inválidos ou sem convite: nada se grava", async () => {
  expect((await enviar({ data: "2999-01-01" })).campo).toBe("data");
  naEtapa("convite");
  await expect(enviar()).rejects.toThrow("redirect:/rito/convite");
  expect(guardar).not.toHaveBeenCalled();
});
