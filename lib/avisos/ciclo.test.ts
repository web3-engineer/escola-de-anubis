import { describe, expect, it } from "vitest";
import { excluirSuspensos, executarCiclo, montarCandidato, type Candidato, type DepsCiclo } from "./ciclo";
import type { Aviso } from "./decidir";
import type { ResultadoEnvio } from "./enviar";

const agora = new Date("2026-11-19T12:00:00Z"); // 09:00 em São Paulo
const candidato = (over: Partial<Candidato> = {}): Candidato => ({
  userId: "u1",
  prefs: { lembreteAtivo: true, lembreteHora: "09:00:00", silencioInicio: "22:00:00", silencioFim: "08:00:00", ceuAtivo: false, fusoIana: "America/Sao_Paulo" },
  temTiragemHoje: false,
  temPesagemHoje: true,
  jaAvisadoHoje: { ritual: false, ceu: false, balanca: false, pushHoje: false },
  inscricoes: [{ id: "i1", endpoint: "https://fcm.googleapis.com/i1", p256dh: "p", auth: "a", falhas: 0 }],
  ...over,
});

/** Dependências em memória; guardam o que foi gravado, marcado e enviado. */
function fake(candidatos: Candidato[], enviar?: DepsCiclo["enviar"]) {
  const gravados = new Set<string>();
  const log = { enviados: [] as string[], marcados: [] as string[], aplicados: [] as ResultadoEnvio[] };
  const deps: DepsCiclo = {
    listarCandidatos: async () => candidatos,
    gravarAviso: async (u: string, a: Aviso) => {
      const k = `${u}|${a.tipo}|${a.dia}`;
      if (gravados.has(k)) return false; // o índice único do banco
      gravados.add(k);
      return true;
    },
    marcarPush: async (u: string, a: Aviso) => {
      log.marcados.push(`${u}|${a.tipo}`);
    },
    aplicarEnvio: async (r: ResultadoEnvio) => {
      log.aplicados.push(r);
    },
    enviar:
      enviar ??
      (async (i) => {
        log.enviados.push(i.id);
      }),
  };
  return { deps, log };
}

describe("executarCiclo", () => {
  it("grava na caixa e envia push a quem tem inscrição", async () => {
    const { deps, log } = fake([candidato()]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 1 });
    expect(log.enviados).toEqual(["i1"]);
    expect(log.marcados).toEqual(["u1|ritual"]);
  });

  it("sem inscrição, grava só na caixa e não chama o enviador", async () => {
    const { deps, log } = fake([candidato({ inscricoes: [] })]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 0 });
    expect(log.enviados).toEqual([]);
  });

  it("rodar duas vezes na mesma janela não duplica aviso nem push", async () => {
    const { deps, log } = fake([candidato()]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 1 });
    expect(await executarCiclo(new Date(agora.getTime() + 60_000), deps)).toEqual({ avisos: 0, pushes: 0 });
    expect(log.enviados).toEqual(["i1"]);
  });

  it("quem não ligou o lembrete não recebe nada", async () => {
    const base = candidato();
    const { deps, log } = fake([candidato({ prefs: { ...base.prefs, lembreteAtivo: false } })]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 0, pushes: 0 });
    expect(log.enviados).toEqual([]);
  });

  it("fora da janela de horário, nada", async () => {
    const { deps } = fake([candidato()]);
    expect(await executarCiclo(new Date("2026-11-19T15:00:00Z"), deps)).toEqual({ avisos: 0, pushes: 0 });
  });

  it("quem já tirou a carta hoje não é lembrado", async () => {
    const { deps } = fake([candidato({ temTiragemHoje: true })]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 0, pushes: 0 });
  });

  it("a inscrição recusada pelo serviço de push (410) é repassada para remoção e o push não conta", async () => {
    const recusa: DepsCiclo["enviar"] = async () => {
      throw Object.assign(new Error("gone"), { statusCode: 410 });
    };
    const { deps, log } = fake([candidato()], recusa);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 0 });
    expect(log.aplicados[0]?.removidas).toEqual(["i1"]);
    expect(log.marcados).toEqual([]);
  });

  it("o erro de uma pessoa não derruba as outras", async () => {
    const { deps } = fake([candidato({ userId: "u1" }), candidato({ userId: "u2" })]);
    const original = deps.gravarAviso;
    deps.gravarAviso = async (u, a) => {
      if (u === "u1") throw new Error("banco indisponível");
      return original(u, a);
    };
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 1 });
  });
});

describe("montarCandidato", () => {
  const prefs = { user_id: "u1", fuso_iana: "America/Sao_Paulo", lembrete_ativo: true, lembrete_hora: "09:00:00", silencio_inicio: "22:00:00", silencio_fim: "08:00:00", ceu_ativo: true };
  const insc = (id: string, user_id: string) => ({ id, user_id, endpoint: `https://fcm.googleapis.com/${id}`, p256dh: "p", auth: "a", falhas: 1 });

  it("converte as colunas do banco e separa só as linhas da pessoa", () => {
    const c = montarCandidato(agora, prefs, [insc("i1", "u1"), insc("i2", "outro")], [], [], []);
    expect(c.userId).toBe("u1");
    expect(c.prefs).toEqual({ lembreteAtivo: true, lembreteHora: "09:00:00", silencioInicio: "22:00:00", silencioFim: "08:00:00", ceuAtivo: true, fusoIana: "America/Sao_Paulo" });
    expect(c.inscricoes.map((i) => i.id)).toEqual(["i1"]);
    expect(c.inscricoes[0]).toMatchObject({ falhas: 1, p256dh: "p", auth: "a" });
  });

  it("usa o dia LOCAL de cada pessoa para a tiragem e para os avisos", () => {
    // 02:00Z de 19/11 ainda é 18/11 em São Paulo.
    const tarde = new Date("2026-11-19T02:00:00Z");
    const c = montarCandidato(
      tarde,
      prefs,
      [],
      [
        { user_id: "u1", tipo: "ritual", dia: "2026-11-18", push_em: "2026-11-18T12:00:00Z" },
        { user_id: "u1", tipo: "ritual", dia: "2026-11-19", push_em: null },
      ],
      [{ user_id: "u1", dia: "2026-11-18", criado_em: "2026-11-18T20:00:00Z" }],
      [],
    );
    expect(c.temTiragemHoje).toBe(true);
    expect(c.jaAvisadoHoje).toEqual({ ritual: true, ceu: false, balanca: false, pushHoje: true });
  });

  it("tiragem e avisos de outra pessoa ou de outro dia não contam", () => {
    const c = montarCandidato(
      agora,
      prefs,
      [],
      [{ user_id: "outro", tipo: "ritual", dia: "2026-11-19", push_em: "2026-11-19T12:00:00Z" }],
      [{ user_id: "outro", dia: "2026-11-19", criado_em: "2026-11-19T11:00:00Z" }, { user_id: "u1", dia: "2026-11-18", criado_em: "2026-11-18T12:00:00Z" }],
      [],
    );
    expect(c.temTiragemHoje).toBe(false);
    expect(c.jaAvisadoHoje).toEqual({ ritual: false, ceu: false, balanca: false, pushHoje: false });
  });

  it("quem tirou a carta há menos de 18 horas não é lembrado, mesmo que o dia local já tenha virado", () => {
    // sorteada às 23:00 de 18/11 em São Paulo (02:00Z); "agora" é 09:00 de 19/11: o baralho só reabre às 17:00.
    const c = montarCandidato(agora, prefs, [], [], [{ user_id: "u1", dia: "2026-11-18", criado_em: "2026-11-19T02:00:00Z" }], []);
    expect(c.temTiragemHoje).toBe(true);
  });

  it("com mais de 18 horas e de outro dia, o lembrete vale", () => {
    const c = montarCandidato(agora, prefs, [], [], [{ user_id: "u1", dia: "2026-11-18", criado_em: "2026-11-18T16:00:00Z" }], []);
    expect(c.temTiragemHoje).toBe(false);
  });
});

describe("montarCandidato: balança", () => {
  const prefs = { user_id: "u1", fuso_iana: "America/Sao_Paulo", lembrete_ativo: true, lembrete_hora: "09:00:00", silencio_inicio: "22:00:00", silencio_fim: "08:00:00", ceu_ativo: false };
  const pes = (user_id: string, dia: string, criado_em = `${dia}T15:00:00Z`) => ({ user_id, dia, criado_em });

  it("a pesagem conta pelo dia local (dia já é a data local)", () => {
    // 02:00Z de 19/11 ainda é 18/11 em São Paulo
    const tarde = new Date("2026-11-19T02:00:00Z");
    expect(montarCandidato(tarde, prefs, [], [], [], [pes("u1", "2026-11-18", "2026-11-18T13:00:00Z")]).temPesagemHoje).toBe(true);
    // 19/11 em Kiritimati (UTC+14), pesada há mais de 12 horas: não é o dia de hoje em São Paulo
    expect(montarCandidato(tarde, prefs, [], [], [], [pes("u1", "2026-11-19", "2026-11-18T11:00:00Z")]).temPesagemHoje).toBe(false);
  });

  it("quem pesou há menos de 12 horas não é lembrado, mesmo que o dia local já tenha virado", () => {
    // pesou às 23:00 de 18/11 em São Paulo (02:00Z); "agora" é 09:00 de 19/11: a balança só reabre às 14:00.
    expect(montarCandidato(agora, prefs, [], [], [], [pes("u1", "2026-11-18", "2026-11-19T02:00:00Z")]).temPesagemHoje).toBe(true);
  });

  it("com mais de 12 horas e de outro dia, o lembrete da balança vale", () => {
    // pesou às 20:00 de 18/11 em São Paulo (23:00Z): 13 horas antes das 09:00 de 19/11.
    expect(montarCandidato(agora, prefs, [], [], [], [pes("u1", "2026-11-18", "2026-11-18T23:00:00Z")]).temPesagemHoje).toBe(false);
  });

  it("a pesagem recente de outra pessoa não conta", () => {
    expect(montarCandidato(agora, prefs, [], [], [], [pes("outro", "2026-11-18", "2026-11-19T02:00:00Z")]).temPesagemHoje).toBe(false);
  });

  it("pesagem de outra pessoa ou de ontem não conta", () => {
    expect(montarCandidato(agora, prefs, [], [], [], [pes("outro", "2026-11-19"), pes("u1", "2026-11-18")]).temPesagemHoje).toBe(false);
  });

  it("jaAvisadoHoje.balanca vem dos avisos do tipo balanca no dia local", () => {
    const c = montarCandidato(agora, prefs, [], [{ user_id: "u1", tipo: "balanca", dia: "2026-11-19", push_em: null }], [], []);
    expect(c.jaAvisadoHoje).toEqual({ ritual: false, ceu: false, balanca: true, pushHoje: false });
  });
});

describe("executarCiclo: balança", () => {
  it("carta tirada e sem pesagem: grava e envia o aviso da balança", async () => {
    const { deps, log } = fake([candidato({ temTiragemHoje: true, temPesagemHoje: false })]);
    expect(await executarCiclo(agora, deps)).toEqual({ avisos: 1, pushes: 1 });
    expect(log.marcados).toEqual(["u1|balanca"]);
  });
});

describe("excluirSuspensos", () => {
  const prefs = (user_id: string) => ({ user_id, fuso_iana: "America/Sao_Paulo", lembrete_ativo: true, lembrete_hora: "09:00:00", silencio_inicio: "22:00:00", silencio_fim: "08:00:00", ceu_ativo: false });

  it("tira do ciclo quem está suspenso e mantém os demais", () => {
    expect(excluirSuspensos([prefs("u1"), prefs("u2"), prefs("u3")], ["u2"]).map((p) => p.user_id)).toEqual(["u1", "u3"]);
  });

  it("sem suspensos, não mexe em ninguém", () => {
    expect(excluirSuspensos([prefs("u1")], [])).toHaveLength(1);
  });
});
