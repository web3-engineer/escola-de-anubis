import type Anthropic from "@anthropic-ai/sdk";
import type { SupabaseClient } from "@supabase/supabase-js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { lerVerbete } from "@/lib/biblioteca/carregar";
import { citacoesDe, conferirCitacoes } from "./citacoes";
import { buscarEstudos, juntar, lerCrossref, lerDoaj, lerEuropePmc, lerOpenAlex, type Estudo } from "./estudos";
import { criarFerramentas } from "./ferramentas";
import { linhasDaTroca, montarHistorico, TROCAS_INTEIRAS, type MensagemGuardada } from "./historico";
import { aberturaDoDia, contextoFios, fiosSoltos, procurarTrocas, trocasAnteriores } from "./lembranca";
import { ehCuidado, escreverPergunta, terminaPerguntando, ultimaPergunta } from "./pergunta";
import { buscarSabedoria, PASSAGENS } from "./sabedoria";

const estudo = (titulo: string, mais: Partial<Estudo> = {}): Estudo => ({ titulo, autores: [], ano: 2020, revista: null, url: `https://doi.org/10.1000/${titulo}`, resumo: "r", citacoes: null, ...mais });

describe("estudos", () => {
  it("lê cada base e limpa o que vem de fora", () => {
    expect(lerOpenAlex({ results: [{ title: "Luto <i>e</i> rito", doi: "https://doi.org/10.1000/A(1)", publication_year: 2020, authorships: [{ author: { display_name: "Ana" } }], primary_location: { source: { display_name: "Death Studies" } }, abstract_inverted_index: { rito: [1], O: [0], cura: [2] }, cited_by_count: 3 }, { title: "Retratado", doi: "10.1000/b", is_retracted: true }] }))
      .toEqual([{ titulo: "Luto e rito", autores: ["Ana"], ano: 2020, revista: "Death Studies", url: "https://doi.org/10.1000/a%281%29", resumo: "O rito cura", citacoes: 3 }]);
    expect(lerCrossref({ message: { items: [{ title: ["Jackal &amp; Gods"], DOI: "10.1628/x", author: [{ given: "T", family: "D" }], issued: { "date-parts": [[2017]] }, "container-title": ["R"], abstract: "<jats:p>Oi</jats:p>" }] } })[0]).toMatchObject({ titulo: "Jackal & Gods", autores: ["T D"], ano: 2017, resumo: "Oi" });
    expect(lerEuropePmc({ resultList: { result: [{ title: "T", pubYear: "2025", doi: "10.3389/x", abstractText: "&lt;b&gt;Oi&lt;/b&gt;" }] } })[0]).toMatchObject({ ano: 2025, resumo: "Oi" });
    expect(lerDoaj({ results: [{ bibjson: { title: "T", year: "2009", link: [{ url: "https://revista.org/1" }] } }, { bibjson: { title: "inseguro", link: [{ url: "javascript:alert(1)" }] } }] }).map((e) => e.url)).toEqual(["https://revista.org/1"]);
    for (const ler of [lerOpenAlex, lerCrossref, lerEuropePmc, lerDoaj]) for (const ruim of [null, {}, { results: [null, 3] }, "x"]) expect(ler(ruim)).toEqual([]);
  });
  it("junta em rodízio, sem repetir, e deixa quem não tem resumo por último", () => {
    expect(juntar([[estudo("a"), estudo("b", { resumo: null })], [estudo("A"), estudo("c")]], 5).map((e) => e.titulo)).toEqual(["a", "c", "b"]);
  });
  it("uma base fora do ar não derruba as outras; todas fora, erro", async () => {
    const cai = async () => { throw new Error("x"); };
    expect(await buscarEstudos("q", 6, [cai, async () => [estudo("a")]])).toHaveLength(1);
    await expect(buscarEstudos("q", 6, [cai, cai])).rejects.toThrow("não responderam");
  });
  it("não espera a base lenta quando já tem o que mostrar, mas espera se ela é a única", async () => {
    const lenta = () => new Promise<Estudo[]>((ok) => setTimeout(() => ok([estudo("z")]), 60));
    expect((await buscarEstudos("q", 6, [async () => [estudo("a")], lenta], 10)).map((e) => e.titulo)).toEqual(["a"]);
    expect((await buscarEstudos("q", 6, [async () => [], lenta], 10)).map((e) => e.titulo)).toEqual(["z"]);
  });
});

describe("textos antigos", () => {
  it("toda passagem tem fonte, link seguro e id único; os temas acham a certa", () => {
    expect(new Set(PASSAGENS.map((p) => p.id)).size).toBe(PASSAGENS.length);
    for (const p of PASSAGENS) { expect(p.url, p.id).toMatch(/^https:\/\//); expect(p.trecho.length, p.id).toBeGreaterThan(30); }
    expect(buscarSabedoria("raiva")[0]!.id).toBe("ptahhotep-23");
    expect(buscarSabedoria("abandono infância")[0]!.id).toBe("plutarco-14");
    expect(buscarSabedoria("horizonte invisível")[0]!.id).toBe("plutarco-44");
    expect(buscarSabedoria("xyzw")).toEqual([]);
  });
  it("os verbetes de Anúbis existem e se ligam", () => {
    for (const s of ["anubis", "sabedoria-do-egito"]) for (const r of lerVerbete(s)!.relacionados) expect(lerVerbete(r), r).not.toBeNull();
  });
});

describe("ferramentas de saber", () => {
  const f = (estudos?: () => Promise<Estudo[]>) => criarFerramentas({ supabase: {} as SupabaseClient, userId: "u", capitulo: 1, fuso: "UTC", leCaderno: false, estudos });
  it("buscar_estudos devolve os links que podem ser citados; base fora do ar vira erro claro", async () => {
    const r = await f(async () => [estudo("a")]).executar("buscar_estudos", { consulta: "grief ritual" });
    expect(r).toMatchObject({ erro: false, links: ["https://doi.org/10.1000/a"] });
    expect(await f(async () => { throw new Error("x"); }).executar("buscar_estudos", { consulta: "grief" })).toMatchObject({ erro: true });
  });
  it("buscar_sabedoria separa o que se cita do que é recontado", async () => {
    const r = await f().executar("buscar_sabedoria", { tema: "abandono infância" });
    expect(r.conteudo).toContain("contado_pela_escola");
    expect(r.links).toContain("https://archive.org/details/plutarchsmoralia05plut");
    expect(JSON.parse((await f().executar("buscar_sabedoria", { tema: "xyzw" })).conteudo).acervo).toHaveLength(PASSAGENS.length);
  });
  it("abrir_biblioteca lê o verbete e o versículo, e recusa caminho estranho", async () => {
    expect((await f().executar("abrir_biblioteca", { href: "/biblioteca/v/anubis" })).conteudo).toContain("Kebehet");
    expect((await f().executar("abrir_biblioteca", { href: "/biblioteca/textos/liber-al/1#I-40" })).conteudo).toContain("#I-40");
    for (const href of ["/biblioteca/v/../../.env", "https://x.com", "/biblioteca/v/nao-existe", "/biblioteca/textos/liber-al/1#nada"]) expect((await f().executar("abrir_biblioteca", { href })).erro, href).toBe(true);
  });
  it("buscar_biblioteca junta os termos quando nenhum texto tem todos", async () => {
    expect((await f().executar("buscar_biblioteca", { consulta: "anúbis caibalion xyzw" })).conteudo).toContain("/biblioteca/v/anubis");
  });
});

describe("citações", () => {
  const provas = [JSON.stringify({ t: "Que o seu coração transborde,\nmas contenha a sua boca. Siga o seu coração enquanto viver" })];
  it("mantém as aspas do que foi lido, mesmo com corte, e tira as do que não foi", () => {
    const real = "Ele diz: “Que o seu coração transborde, mas contenha a sua boca.”";
    expect(conferirCitacoes(real, provas)).toBe(real);
    const corte = 'Diz: "Que o seu coração transborde… Siga o seu coração enquanto viver"';
    expect(conferirCitacoes(corte, provas)).toBe(corte);
    expect(conferirCitacoes('Ptahhotep diz: "O sábio nunca teme a noite que chega."', provas)).toBe("Ptahhotep diz: O sábio nunca teme a noite que chega.");
  });
  it("palavras antigas de Anúbis não provam citação; o que já estava entre aspas, sim", async () => {
    expect(citacoesDe('Disse: "a" e “b c”, sem prova d.')).toEqual(["a", "b c"]);
    const linhas = [{ thread_id: "b", papel: "assistant", texto: "Alguém disse: a dor é uma porta que ninguém abriu. E “siga o coração”.", criado_em: "2026-12-22T10:00:00Z" }, { thread_id: "b", papel: "user", texto: "minha pergunta", criado_em: "2026-12-22T10:00:00Z" }];
    const q: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: linhas, error: null }).then(ok) };
    for (const m of ["select", "eq", "order", "limit", "neq"]) q[m] = () => q;
    const r = await criarFerramentas({ supabase: { from: () => q } as unknown as SupabaseClient, userId: "u", capitulo: 1, fuso: "UTC", leCaderno: false }).executar("lembrar_conversas", { busca: null, limite: null });
    expect(r.conteudo).toContain("a dor é uma porta");
    expect(r.prova).toBe("minha pergunta\nsiga o coração");
  });
  it("não mexe em expressão curta nem no endereço de um link", () => {
    for (const t of ['a "pena de Maat"', '[x](/a "um título bem comprido que tem palavras")'.replace(' "um título bem comprido que tem palavras"', ""), "sem aspas"]) expect(conferirCitacoes(t, provas)).toBe(t);
  });
});

describe("a pergunta que fica", () => {
  it("reconhece o fim em pergunta e a resposta de cuidado", () => {
    for (const t of ["O que pesa?", "**O que pesa?**", "“O que pesa?”\n", "*O que pesa?* "]) expect(terminaPerguntando(t), t).toBe(true);
    for (const t of ["O que pesa? Pense nisso.", "Fim."]) expect(terminaPerguntando(t), t).toBe(false);
    expect(ehCuidado("Ligue 188 agora")).toBe(true);
    expect(ehCuidado("no ano de 1880")).toBe(false);
  });
  it("tira só a última pergunta, sem Markdown; de uma resposta de cuidado, nada", () => {
    expect(ultimaPergunta("O rio passa.\n\nVocê o viu. **O que ficou na margem?**")).toBe("O que ficou na margem?");
    expect(ultimaPergunta("Leia [[anubis|Anúbis]]. O que [ele](/x) guarda em você?")).toBe("O que ele guarda em você?");
    expect(ultimaPergunta("O CVV atende no 188. Quem pode ficar com você agora?")).toBeNull();
    expect(ultimaPergunta("Fim.")).toBeNull();
  });
  const cliente = (texto: string, stop_reason = "end_turn") => ({ beta: { messages: { stream: () => ({ finalMessage: async () => ({ content: [{ type: "text", text: texto }], stop_reason, usage: { input_tokens: 3, output_tokens: 2 } }) }) } } }) as unknown as Anthropic;
  it("aceita só uma pergunta de verdade", async () => {
    expect(await escreverPergunta(cliente("“O que você teme perder?”"), "m", "p", "r")).toEqual({ texto: "O que você teme perder?", entrada: 3, saida: 2 });
    for (const [t, fim] of [["Pense nisso.", "end_turn"], ["Uma?\nDuas?", "end_turn"], ["", "refusal"]] as const) expect(await escreverPergunta(cliente(t, fim), "m", "p", "r")).toBeNull();
  });
});

describe("histórico", () => {
  const troca = (n: number, no_historico = true): MensagemGuardada[] => [
    { papel: "user", conteudo: { role: "user", content: `p${n}` }, texto: `p${n}`, no_historico },
    { papel: "assistant", conteudo: [{ role: "assistant", content: [{ type: "tool_use", id: "x" }] }, { role: "user", content: [] }, { role: "assistant", content: [{ type: "text", text: `r${n}` }] }], texto: `r${n}`, no_historico },
  ];
  it("as últimas trocas voltam inteiras; as antigas, só o que foi dito; as recusadas, não voltam", () => {
    const h = montarHistorico([...troca(1), ...troca(99, false), ...[2, 3, 4, 5].flatMap((n) => troca(n))]);
    expect(h.slice(0, 4)).toEqual([{ role: "user", content: "p1" }, { role: "assistant", content: "r1" }, { role: "user", content: "p2" }, { role: "assistant", content: "r2" }]);
    expect(h).toHaveLength(4 + TROCAS_INTEIRAS * 4);
    expect(JSON.stringify(h)).not.toContain("p99");
  });
  it("conversa sem fim não cresce sem fim, e sempre começa pela pessoa", () => {
    const h = montarHistorico(Array.from({ length: 60 }, (_, n) => troca(n).map((m) => ({ ...m, texto: "x".repeat(3000) }))).flat());
    expect(h.length).toBeLessThan(40);
    expect(h[0]!.role).toBe("user");
    expect(montarHistorico([])).toEqual([]);
  });
});

describe("gravar a troca", () => {
  it("as duas linhas têm os mesmos campos: o que faltasse numa iria nulo ao banco, que recusa", () => {
    const [p, r] = linhasDaTroca({ conversa: "c", membro: "u", pergunta: "p", turno: [], texto: "r", links: ["https://a.org"], noHistorico: true, tokensEntrada: 1, tokensSaida: 2 });
    expect(Object.keys(p!).sort()).toEqual(Object.keys(r!).sort());
    expect(p!.links_validos).toEqual([]);
    expect(r!.links_validos).toEqual(["https://a.org"]);
  });
});

describe("lembrança", () => {
  const linhas = [
    { thread_id: "b", papel: "assistant", texto: "O rio volta. O que ficou na margem?", criado_em: "2026-12-22T10:00:00Z" },
    { thread_id: "b", papel: "user", texto: "saudade da minha avó", criado_em: "2026-12-22T10:00:00Z" },
    { thread_id: "a", papel: "assistant", texto: "Ligue 188. Quem está com você?", criado_em: "2026-12-20T10:00:00Z" },
    { thread_id: "a", papel: "user", texto: "não aguento", criado_em: "2026-12-20T10:00:00Z" },
  ];
  const sb = () => {
    const q: Record<string, unknown> = { then: (ok: (v: unknown) => unknown) => Promise.resolve({ data: linhas, error: null }).then(ok) };
    for (const m of ["select", "eq", "order", "limit", "neq"]) q[m] = vi.fn(() => q);
    return { from: () => q, q } as unknown as SupabaseClient & { q: Record<string, ReturnType<typeof vi.fn>> };
  };
  it("junta pergunta e resposta, fora a conversa atual, e acha pelo assunto", async () => {
    const s = sb();
    const t = await trocasAnteriores(s, "atual");
    expect(s.q.neq).toHaveBeenCalledWith("thread_id", "atual");
    expect(t.map((x) => x.pergunta)).toEqual(["saudade da minha avó", "não aguento"]);
    expect(procurarTrocas(t, "avo", 4)).toHaveLength(1);
    expect(procurarTrocas(t, null, 1)).toHaveLength(1);
  });
  it("retoma a última pergunta, nunca a de um momento de crise", async () => {
    const fios = fiosSoltos(await trocasAnteriores(sb()));
    expect(fios).toEqual([{ conversa: "b", dia: "2026-12-22", pergunta: "O que ficou na margem?" }]);
    expect(contextoFios(fios, new Date())).toContain("O que ficou na margem?");
  });
  it("sem fio, a pergunta do dia: a mesma o dia todo, outra amanhã", () => {
    const a = aberturaDoDia(new Date("2026-12-24T04:00:00Z"));
    expect(aberturaDoDia(new Date("2026-12-25T02:00:00Z"))).toBe(a);
    expect(aberturaDoDia(new Date("2026-12-25T04:00:00Z"))).not.toBe(a);
    expect(contextoFios([], new Date("2026-12-24T04:00:00Z"))).toContain(a);
  });
});
afterEach(() => vi.restoreAllMocks());
