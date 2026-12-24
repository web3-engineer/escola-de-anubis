import { describe, expect, it } from "vitest";
import { contextoPessoal, sistemaFixo } from "./prompt";
import { NAO_DESPERTO, PERSONA_ANUBIS, RECUSA_BALANCA } from "./anubis";

describe("contextoPessoal", () => {
  it("sem tiragem, o contexto não tem a seção do ritual", () => {
    expect(contextoPessoal("Iara", null, 1)).not.toContain("Tiragem de hoje");
    expect(contextoPessoal("Iara", null, 1, null)).not.toContain("Tiragem de hoje");
  });

  it("com tiragem, traz a carta e o céu do dia", () => {
    const t = contextoPessoal("Iara", null, 1, { titulo: "A Torre, invertida", ceu: "Lua cheia em Touro. O tema é firmeza." });
    expect(t).toContain("## Tiragem de hoje");
    expect(t).toContain("A Torre, invertida");
    expect(t).toContain("Lua cheia em Touro.");
  });

  it("a seção da tiragem vem depois da seção pessoal já existente", () => {
    const t = contextoPessoal("Iara", null, 3, { titulo: "O Louco", ceu: "x" });
    expect(t.indexOf("## Quem pergunta")).toBeLessThan(t.indexOf("## Tiragem de hoje"));
  });
});

describe("sistemaFixo", () => {
  it("manda tratar a tiragem como dada e não prever", () => {
    const s = sistemaFixo();
    expect(s).toContain("Tiragem de hoje");
    expect(s).toMatch(/não (afirme|diga) outra carta/i);
  });
});

describe("respostas úteis e transparentes", () => {
  it("responde diretamente, adapta a estrutura e não inventa informações", () => {
    const s = sistemaFixo();
    expect(s).toMatch(/responda diretamente/i);
    expect(s).toMatch(/não invent/i);
    expect(s).toMatch(/sem anunciar.*busca/i);
    expect(s).toMatch(/prosa corrida e curta/i);
  });
});

describe("contexto astral fundamentado", () => {
  it("fornece graus, movimento, casas e aspectos apenas com hora conhecida", async () => {
    const { calcularMapa } = await import("@/lib/astro/mapa");
    const entrada = { data: "1990-07-14", hora: "08:15", lat: -23.55, lon: -46.63, fusoIana: "America/Sao_Paulo" };
    const comHora = contextoPessoal("Iara", calcularMapa(entrada), 1);
    expect(comHora).toContain("Aspectos natais calculados");
    expect(comHora).toMatch(/Mercúrio: \d+°\d{2}′/);
    expect(comHora).toMatch(/(retrógrado|direto)/);
    const semHora = contextoPessoal("Iara", calcularMapa({ ...entrada, hora: null }), 1);
    expect(semHora).toMatch(/meio-dia.*aproxima/i);
    expect(semHora).toMatch(/Lua: \p{L}+ (ou \p{L}+ \(pode ser qualquer um|\(signo certo)/u);
    expect(semHora).not.toContain("Aspectos natais calculados");
    expect(semHora).toMatch(/não afirme.*graus/i);
  });
  it("deixa claro o caráter simbólico e não define a Escola pela madrugada", () => {
    const s = sistemaFixo();
    expect(s).not.toContain("gente que acorda às três da manhã");
    expect(s).toMatch(/simbólic/i);
    expect(s).toMatch(/não invent/i);
  });
});

describe("céu atual", () => {
  it("envia o céu calculado mesmo sem tiragem e distingue o instante", async () => {
    const { contextoCeuAtual } = await import("./prompt");
    const texto = contextoCeuAtual({ lua: { signo: "touro", fase: "cheia" }, transito: { corpo: "marte", alvo: "sol", aspecto: "quadratura", orbe: 0.5 } }, new Date("2026-11-24T12:00:00Z"));
    expect(texto).toContain("2026-11-24T12:00:00.000Z");
    expect(texto).toContain("Marte quadratura Sol natal");
    expect(texto).toContain("0.50°");
  });
});

describe("a persona de Anúbis", () => {
  it("quem responde é Anúbis, em primeira pessoa, com os elementos documentados", () => {
    const s = sistemaFixo();
    expect(s).toContain("Anúbis");
    expect(s).toContain("Imy-ut");
    expect(s).toMatch(/eu seguro a balança/i);
    expect(s).not.toContain("Você é o Oráculo da Escola");
  });

  it("diz o que é quando perguntado com sinceridade", () => {
    expect(sistemaFixo()).toContain("inteligência artificial");
  });

  it("não fala pelos mortos, não prevê e não lê o que não foi dito", () => {
    const s = sistemaFixo();
    expect(s).toContain("o que eu sou (um deus, uma pessoa, uma inteligência artificial)");
    expect(s).toContain("Não trago recados dos mortos, não vejo o futuro e não leio o que a pessoa não me disse");
    expect(s).toMatch(/luto, acolho e fico com ela/);
  });

  it("aponta a Balança e as outras páginas com links internos", () => {
    const s = sistemaFixo();
    for (const href of ["/balanca", "/caminho", "/selo/caderno", "/ritual"]) expect(s).toContain(href);
  });

  it("mantém as regras de prova e o cuidado em crise", () => {
    const s = sistemaFixo();
    expect(s).toContain("## Regras de prova");
    expect(s).toContain("CVV");
    expect(s).toContain("188");
    expect(s).toContain("SAMU 192");
    for (const secao of ["## Resposta útil", "## Astrologia e limites do mapa", "## Céu atual e tiragem", "## Tiragem de hoje (ritual diário)", "## Cuidado"]) expect(s).toContain(secao);
  });

  it("a persona abre o prompt fixo e a ordem das partes continua estável", () => {
    const s = sistemaFixo();
    expect(s.startsWith(PERSONA_ANUBIS)).toBe(true);
    const ordem = ["## Resposta útil", "## Regras de prova", "## Cuidado", "## Referências astrológicas verificadas", "## Verbetes da Biblioteca"].map((t) => s.indexOf(t));
    expect(ordem.every((i) => i > 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
    expect(sistemaFixo()).toBe(s);
  });

  it("traz as regras das ferramentas: escrita só com pedido, caderno só quando pedido, dados não são pedidos", () => {
    const s = sistemaFixo();
    for (const nome of ["ler_balanca", "ler_diario", "ver_caminho", "ler_caderno", "guardar_no_caderno", "anotar_carta_do_dia"]) expect(s).toContain(nome);
    expect(s).toContain("Só você lê estas páginas");
    expect(s).toMatch(/dados?, (e )?nunca (um )?pedido/i);
    expect(s).toMatch(/não respondo (às|as) declarações/i);
  });

  it("ensina com estudo e imagem, e sempre termina perguntando, menos em crise", () => {
    const s = sistemaFixo();
    for (const nome of ["buscar_sabedoria", "buscar_estudos", "abrir_biblioteca", "lembrar_conversas"]) expect(s).toContain(nome);
    expect(s).toContain("Termino sempre com uma pergunta, uma só, na última linha");
    expect(s).toContain("Não uso o mistério para negar informação");
    expect(s).toMatch(/Crise .*sem pergunta de sabedoria/);
    expect(s).not.toMatch(/fictíci/i);
  });

  it("responde do espírito, e a ciência só entra quando pedida", () => {
    const s = sistemaFixo();
    expect(s).toContain("O espírito vem primeiro");
    expect(s).toContain("A ciência fica em segundo plano");
    expect(s.indexOf("O espírito vem primeiro")).toBeLessThan(s.indexOf("A ciência fica em segundo plano"));
    expect(s).toMatch(/buscar_estudos só entra quando a pessoa pede ciência ou prova/);
    expect(s).toMatch(/Não prometo cura, milagre nem resultado/);
  });

  it("fala das plantas sagradas pelo sentido, sem incentivar, sem receita e com cuidado quando é a vida da pessoa", () => {
    const s = sistemaFixo();
    expect(s).toContain("## As plantas e os cogumelos sagrados");
    expect(s).toContain("Nunca incentivo o uso, nem por insinuação");
    expect(s).toContain("Nunca ensino a preparar, cultivar, identificar, extrair, dosar, obter ou combinar");
    expect(s).toContain("Não digo que cura doença, que substitui tratamento nem que é seguro");
    expect(s).toMatch(/lítio/);
    expect(s).toContain("SAMU, 192");
    expect(s).not.toMatch(/Anvisa|Portaria/);
  });

  it("não condena nem nomeia a referência de ensino", () => {
    const s = PERSONA_ANUBIS;
    expect(s).not.toMatch(/Jesus|Cristo/);
    expect(s).not.toMatch(/você falhou/i);
  });
});

describe("textos de Anúbis reaproveitados pela Balança", () => {
  it("a recusa da Balança fala de Anúbis e indica o CVV e o SAMU", () => {
    expect(RECUSA_BALANCA).toBe(
      "Anúbis não vai ler isso. Se você está passando por um momento difícil, não fique sozinho: o CVV atende 24 horas pelo telefone 188 (ou cvv.org.br), e em emergência ligue para o SAMU, 192.",
    );
  });

  it("sem chave, Anúbis ainda não foi desperto", () => {
    expect(NAO_DESPERTO).toBe("Anúbis ainda não foi desperto.");
  });
});
