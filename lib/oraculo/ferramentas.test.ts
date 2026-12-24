import { describe, expect, it } from "vitest";
import { diaLocal } from "@/lib/ritual/dia";
import { criarFerramentas, pedeCaderno, type ContextoFerramentas } from "./ferramentas";
import { SELOS_DE_ESCRITA } from "./selos";

type Chamada = { tabela: string; op: "insert" | "update"; valor: Record<string, unknown> };

/** Supabase falso encadeável: cada tabela devolve as linhas dadas; insert/update ficam registrados. */
function falso(tabelas: Record<string, unknown[]>, falha = false) {
  const chamadas: Chamada[] = [];
  const sb = {
    from(tabela: string) {
      const linhas = tabelas[tabela] ?? [];
      const resultado = { data: falha ? null : linhas, error: falha ? { message: "boom" } : null };
      const cadeia: Record<string, unknown> = {
        then: (ok: (v: unknown) => unknown, ko?: (e: unknown) => unknown) => Promise.resolve(resultado).then(ok, ko),
        maybeSingle: () => Promise.resolve({ data: linhas[0] ?? null, error: null }),
        insert(valor: Record<string, unknown>) {
          chamadas.push({ tabela, op: "insert", valor });
          return Promise.resolve({ data: null, error: falha ? { message: "boom" } : null });
        },
        update(valor: Record<string, unknown>) {
          chamadas.push({ tabela, op: "update", valor });
          return cadeia;
        },
      };
      for (const m of ["select", "eq", "neq", "gte", "order", "limit"]) cadeia[m] = () => cadeia;
      return cadeia;
    },
  };
  return { sb: sb as unknown as ContextoFerramentas["supabase"], chamadas };
}

const FUSO = "America/Sao_Paulo";
const ctx = (sb: ContextoFerramentas["supabase"], extra: Partial<ContextoFerramentas> = {}): ContextoFerramentas => ({
  supabase: sb, userId: "u1", capitulo: 1, fuso: FUSO, leCaderno: true, ...extra,
});
const hoje = () => diaLocal(new Date(), FUSO);

describe("definições", () => {
  it("só inclui ler_caderno quando a pessoa pediu", () => {
    const { sb } = falso({});
    const sem = criarFerramentas(ctx(sb, { leCaderno: false })).definicoes.map((d) => d.name);
    const com = criarFerramentas(ctx(sb)).definicoes.map((d) => d.name);
    expect(sem).not.toContain("ler_caderno");
    expect(com).toEqual(["buscar_biblioteca", "abrir_biblioteca", "buscar_sabedoria", "buscar_estudos", "lembrar_conversas", "ler_balanca", "ler_diario", "ver_caminho", "ler_caderno", "guardar_no_caderno", "anotar_carta_do_dia"]);
  });

  it("toda definição é estrita, fechada e com streaming ansioso", () => {
    const { sb } = falso({});
    for (const d of criarFerramentas(ctx(sb)).definicoes) {
      const s = d.input_schema as { additionalProperties?: boolean; required?: string[]; properties?: Record<string, unknown> };
      expect(d.strict).toBe(true);
      expect(d.eager_input_streaming).toBe(true);
      expect(s.additionalProperties).toBe(false);
      expect([...(s.required ?? [])].sort()).toEqual(Object.keys(s.properties ?? {}).sort());
    }
  });

  it("campos anuláveis usam anyOf (forma documentada dos schemas estritos), sem lista de tipos", () => {
    const { sb } = falso({});
    const defs = criarFerramentas(ctx(sb)).definicoes;
    expect(JSON.stringify(defs)).not.toMatch(/"type":\[/);
    const props = (nome: string) => (defs.find((d) => d.name === nome)!.input_schema as { properties: Record<string, { anyOf?: unknown; description?: string }> }).properties;
    for (const [nome, campo, tipo] of [["ler_balanca", "dias", "integer"], ["ler_diario", "limite", "integer"], ["ler_caderno", "busca", "string"], ["ler_caderno", "limite", "integer"]] as const) {
      expect(props(nome)[campo]!.anyOf, `${nome}.${campo}`).toEqual([{ type: tipo }, { type: "null" }]);
      expect(props(nome)[campo]!.description).toBeTruthy();
    }
    expect(defs.find((d) => d.name === "ver_caminho")!.input_schema).toEqual({ type: "object", properties: {}, required: [], additionalProperties: false });
  });

  it("as ferramentas de escrita e o caderno trazem o aviso de uso", () => {
    const { sb } = falso({});
    const d = Object.fromEntries(criarFerramentas(ctx(sb)).definicoes.map((x) => [x.name, x.description ?? ""]));
    expect(d.guardar_no_caderno).toMatch(/^Use só quando a pessoa pediu isso na pergunta deste turno ou aceitou uma oferta sua\./);
    expect(d.anotar_carta_do_dia).toMatch(/^Use só quando a pessoa pediu isso na pergunta deste turno ou aceitou uma oferta sua\./);
    expect(d.ler_caderno).toMatch(/^O caderno é privado: use só porque a pessoa pediu para você ler o que ela escreveu\./);
  });
});

describe("escritas e selos", () => {
  it("toda ferramenta que pode trazer acao é uma chave de SELOS_DE_ESCRITA, com o mesmo rótulo e link", async () => {
    // Entradas válidas para cada ferramenta: uma ferramenta nova sem entrada aqui faz o teste falhar.
    const entradas: Record<string, unknown> = {
      buscar_biblioteca: { consulta: "vontade" },
      abrir_biblioteca: { href: "/biblioteca/v/anubis" },
      buscar_sabedoria: { tema: "coração" },
      buscar_estudos: { consulta: "grief ritual" },
      lembrar_conversas: { busca: null, limite: null },
      ler_balanca: { dias: null },
      ler_diario: { limite: null },
      ver_caminho: {},
      ler_caderno: { busca: null, limite: null },
      guardar_no_caderno: { texto: "Uma página." },
      anotar_carta_do_dia: { texto: "Uma nota." },
    };
    const { sb } = falso({
      ritual_tiragens: [{ id: "t1", dia: hoje(), fuso_iana: FUSO, carta: 16, invertida: false, ceu: {}, nota: null, criado_em: "x" }],
      caderno_paginas: [],
      pesagens: [],
      caminho_provas: [],
    });
    const f = criarFerramentas(ctx(sb, { estudos: async () => [] }));
    const comAcao: string[] = [];
    for (const d of f.definicoes) {
      expect(Object.hasOwn(entradas, d.name), `falta entrada de teste para ${d.name}`).toBe(true);
      const r = await f.executar(d.name, entradas[d.name]);
      expect(r.erro, d.name).toBe(false);
      if (r.acao) {
        comAcao.push(d.name);
        expect(r.acao).toEqual({ nome: d.name, ...SELOS_DE_ESCRITA[d.name as keyof typeof SELOS_DE_ESCRITA] });
      }
    }
    expect(comAcao.sort()).toEqual(Object.keys(SELOS_DE_ESCRITA).sort());
  });
});

describe("escrita", () => {
  it("rejeita texto vazio, longo demais e nome desconhecido sem gravar", async () => {
    const { sb, chamadas } = falso({});
    const f = criarFerramentas(ctx(sb));
    expect((await f.executar("guardar_no_caderno", { texto: "   " })).erro).toBe(true);
    expect((await f.executar("guardar_no_caderno", { texto: "a".repeat(20001) })).erro).toBe(true);
    expect((await f.executar("guardar_no_caderno", {})).erro).toBe(true);
    expect((await f.executar("nao_existe", {})).erro).toBe(true);
    expect(chamadas).toEqual([]);
  });

  it("guarda uma página no caderno e devolve a ação", async () => {
    const { sb, chamadas } = falso({});
    const r = await criarFerramentas(ctx(sb)).executar("guardar_no_caderno", { texto: "Pesar o coração." });
    expect(r.erro).toBe(false);
    expect(r.acao).toEqual({ nome: "guardar_no_caderno", rotulo: "Guardado no seu caderno", href: "/selo/caderno" });
    expect(JSON.parse(r.conteudo).id).toBe(chamadas[0].valor.id);
    expect(chamadas).toHaveLength(1);
    expect(chamadas[0]).toMatchObject({ tabela: "caderno_paginas", op: "insert", valor: { user_id: "u1", texto: "Pesar o coração.", contexto: null } });
    expect(chamadas[0].valor.id).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("falha do banco vira erro curto em português", async () => {
    const { sb } = falso({}, true);
    const r = await criarFerramentas(ctx(sb)).executar("guardar_no_caderno", { texto: "x" });
    expect(r.erro).toBe(true);
    expect(r.conteudo).not.toContain("boom");
  });

  it("sem carta hoje, não anota", async () => {
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia: "2020-01-01", fuso_iana: FUSO, nota: null }] });
    const r = await criarFerramentas(ctx(sb)).executar("anotar_carta_do_dia", { texto: "oi" });
    expect(r).toMatchObject({ erro: true, conteudo: "Ainda não há carta tirada hoje." });
    expect(chamadas).toEqual([]);
  });

  it("'hoje' vale no fuso da carta, não no do aparelho", async () => {
    // O dia da carta é hoje em São Paulo, mas não no fuso em que ela foi tirada (um dos dois extremos sempre difere).
    const dia = diaLocal(new Date(), FUSO);
    const outro = ["Pacific/Kiritimati", "Pacific/Pago_Pago"].find((f) => diaLocal(new Date(), f) !== dia)!;
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia, fuso_iana: outro, nota: null }] });
    const r = await criarFerramentas(ctx(sb, { fuso: FUSO })).executar("anotar_carta_do_dia", { texto: "oi" });
    expect(r).toMatchObject({ erro: true, conteudo: "Ainda não há carta tirada hoje." });
    expect(chamadas).toEqual([]);
  });

  it("texto da nota tem no máximo 1.000 caracteres", async () => {
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia: hoje(), fuso_iana: FUSO, nota: null }] });
    expect((await criarFerramentas(ctx(sb)).executar("anotar_carta_do_dia", { texto: "a".repeat(1001) })).erro).toBe(true);
    expect(chamadas).toEqual([]);
  });

  it("não passa de 2.000 caracteres e não muda a nota", async () => {
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia: hoje(), fuso_iana: FUSO, nota: "a".repeat(1990) }] });
    const r = await criarFerramentas(ctx(sb)).executar("anotar_carta_do_dia", { texto: "b".repeat(20) });
    expect(r).toMatchObject({ erro: true, conteudo: "A nota da carta passaria de 2.000 caracteres." });
    expect(chamadas).toEqual([]);
  });

  it("acrescenta à nota com uma linha em branco e devolve a ação", async () => {
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia: hoje(), fuso_iana: FUSO, nota: "Antes." }] });
    const r = await criarFerramentas(ctx(sb)).executar("anotar_carta_do_dia", { texto: "Depois." });
    expect(r.erro).toBe(false);
    expect(r.acao).toEqual({ nome: "anotar_carta_do_dia", rotulo: "Anotado na carta de hoje", href: "/ritual/diario" });
    expect(chamadas).toEqual([{ tabela: "ritual_tiragens", op: "update", valor: { nota: "Antes.\n\nDepois." } }]);
  });

  it("sem nota anterior, grava só o texto novo", async () => {
    const { sb, chamadas } = falso({ ritual_tiragens: [{ id: "t1", dia: hoje(), fuso_iana: FUSO, nota: null }] });
    await criarFerramentas(ctx(sb)).executar("anotar_carta_do_dia", { texto: "Primeira." });
    expect(chamadas[0].valor).toEqual({ nota: "Primeira." });
  });
});

describe("leitura", () => {
  it("ler_balanca: pesagens e porDeclaracao, linhas do membro em palavras_do_membro, até 4.000 caracteres", async () => {
    const pesagens = Array.from({ length: 30 }, (_, i) => ({
      id: `p${i}`, dia: `2026-11-${String(30 - i).padStart(2, "0")}`, ciclo_pos: i, leituras_no_dia: 0, leitura: null,
      respostas: [
        { n: 1, peso: "pesa", linha: "Escrevi uma linha bem longa sobre o meu dia. ".repeat(4) },
        { n: 2, peso: "leve", linha: null },
        { n: 3, peso: "pesa", linha: "outra" },
      ],
    }));
    const { sb } = falso({ pesagens });
    const r = await criarFerramentas(ctx(sb)).executar("ler_balanca", { dias: 30 });
    expect(r.erro).toBe(false);
    expect(r.conteudo.length).toBeLessThanOrEqual(4000);
    const j = JSON.parse(r.conteudo);
    expect(Array.isArray(j.pesagens)).toBe(true);
    expect(Array.isArray(j.porDeclaracao)).toBe(true);
    expect(JSON.stringify(j.pesagens[0])).toContain("palavras_do_membro");
    expect(j.pesagens[0].declaracoes).toEqual([{ n: 1, peso: "pesa" }, { n: 2, peso: "leve" }, { n: 3, peso: "pesa" }]);
    expect(j.pesagens[0].leitura).toBe(false);
    expect(j.pesagens[0].dia).toBe("2026-11-30");
    expect(j.pesagens.length).toBeLessThan(30);
  });

  it("ler_balanca: se não couber, tira primeiro as declarações que menos pesaram e mantém os dias", async () => {
    // 14 pesagens cobrem as 42 declarações; pesam só as de n par.
    const pesagens = Array.from({ length: 14 }, (_, i) => ({
      id: `p${i}`, dia: `2026-11-${String(30 - i).padStart(2, "0")}`, ciclo_pos: i, leituras_no_dia: 0, leitura: null,
      respostas: [1, 2, 3].map((k) => {
        const n = 3 * i + k;
        return { n, peso: n % 2 === 0 ? "pesa" : "leve", linha: null };
      }),
    }));
    const { sb } = falso({ pesagens });
    const r = await criarFerramentas(ctx(sb)).executar("ler_balanca", { dias: 14 });
    expect(r.conteudo.length).toBeLessThanOrEqual(4000);
    const j = JSON.parse(r.conteudo) as { truncado?: boolean; pesagens: unknown[]; porDeclaracao: { n: number; pesou: number }[] };
    expect(j.truncado).toBe(true);
    expect(j.pesagens).toHaveLength(14);
    expect(j.porDeclaracao.length).toBeGreaterThan(0);
    expect(j.porDeclaracao.length).toBeLessThan(42);
    // As que pesaram (21) saem por último: ou todas ficaram, ou só restam declarações que pesaram.
    const pesaram = j.porDeclaracao.filter((d) => d.pesou > 0).length;
    expect(pesaram).toBe(Math.min(21, j.porDeclaracao.length));
  });

  it("ler_balanca aceita dias nulo", async () => {
    const { sb } = falso({ pesagens: [] });
    const r = await criarFerramentas(ctx(sb)).executar("ler_balanca", { dias: null });
    expect(r.erro).toBe(false);
  });

  it("ler_diario: título com 'invertida' e nota em palavras_do_membro", async () => {
    const { sb } = falso({ ritual_tiragens: [{ id: "t", dia: "2026-12-02", carta: 16, invertida: true, ceu: {}, nota: "Foi duro.", criado_em: "x" }] });
    const r = await criarFerramentas(ctx(sb)).executar("ler_diario", { limite: 5 });
    const j = JSON.parse(r.conteudo);
    expect(r.conteudo.length).toBeLessThanOrEqual(4000);
    expect(j.tiragens[0].carta).toMatch(/invertida/);
    expect(j.tiragens[0].palavras_do_membro).toBe("Foi duro.");
  });

  const paginas = [
    { id: "a", texto: "Sobre a vontade e o caminho. " + "x".repeat(900), contexto: null, criado_em: "2026-12-02T10:00:00Z", atualizado_em: "" },
    { id: "b", texto: "Coração leve", contexto: null, criado_em: "2026-12-01T10:00:00Z", atualizado_em: "" },
    { id: "c", texto: "Outra página", contexto: null, criado_em: "2026-11-30T10:00:00Z", atualizado_em: "" },
  ];

  it("ler_caderno: respeita limite e prévia de 600", async () => {
    const { sb } = falso({ caderno_paginas: paginas });
    const r = await criarFerramentas(ctx(sb)).executar("ler_caderno", { busca: null, limite: 2 });
    const j = JSON.parse(r.conteudo);
    expect(j.paginas).toHaveLength(2);
    expect(j.paginas[0].palavras_do_membro.length).toBeLessThanOrEqual(600);
    expect(j.paginas[0]).toMatchObject({ id: "a", data: "2026-12-02", contexto: null });
    expect(r.conteudo.length).toBeLessThanOrEqual(4000);
  });

  it("ler_caderno: busca sem acento nem caixa", async () => {
    const { sb } = falso({ caderno_paginas: paginas });
    const r = await criarFerramentas(ctx(sb)).executar("ler_caderno", { busca: "CORACAO", limite: 5 });
    const j = JSON.parse(r.conteudo);
    expect(j.paginas).toHaveLength(1);
    expect(j.paginas[0].palavras_do_membro).toBe("Coração leve");
  });

  it("ler_caderno não existe quando a pessoa não pediu", async () => {
    const { sb } = falso({ caderno_paginas: paginas });
    const r = await criarFerramentas(ctx(sb, { leCaderno: false })).executar("ler_caderno", { busca: null, limite: null });
    expect(r.erro).toBe(true);
  });

  it("ver_caminho: porta atual, feitas, pendentes e podePesar", async () => {
    const { sb } = falso({ caminho_provas: [{ prova: "ritual" }] });
    const r = await criarFerramentas(ctx(sb)).executar("ver_caminho", {});
    const j = JSON.parse(r.conteudo);
    expect(j.capitulo).toBe(1);
    expect(j.feitas.map((p: { id: string }) => p.id)).toEqual(["ritual"]);
    expect(j.pendentes.length).toBe(2);
    expect(j.pendentes[0]).toHaveProperty("texto");
    expect(j.pendentes[0]).toHaveProperty("onde");
    expect(j.podePesar).toBe(false);
  });

  it("buscar_biblioteca continua disponível", async () => {
    const { sb } = falso({});
    const r = await criarFerramentas(ctx(sb)).executar("buscar_biblioteca", { consulta: "vontade" });
    expect(r.erro).toBe(false);
  });
});

describe("pedeCaderno", () => {
  it("reconhece pedidos que citam o caderno", () => {
    expect(pedeCaderno("O que você acha do que escrevi ontem?")).toBe(true);
    expect(pedeCaderno("Leia MINHAS PÁGINAS")).toBe(true);
    expect(pedeCaderno("o que é a vontade?")).toBe(false);
    expect(pedeCaderno("Olha minhas anotações de ontem")).toBe(true);
    expect(pedeCaderno("Meu CADERNO, o que diz?")).toBe(true);
  });

  it("só palavras inteiras: 'descrevi' e 'reanotei' não abrem o caderno", () => {
    expect(pedeCaderno("Eu descrevi o sonho para você")).toBe(false);
    expect(pedeCaderno("reanotei a data")).toBe(false);
  });
});
