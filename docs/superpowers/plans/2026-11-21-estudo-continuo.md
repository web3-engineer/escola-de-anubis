# Estudo contínuo — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar o Caderno com lápis fixo (C12), Pergaminho do dia (C2), Retomar estudos (C1), Natureza do conteúdo (C4) e Filtros na busca (C6).

**Architecture:** Conteúdo novo em markdown/frontmatter lido por `lib/biblioteca` e `lib/pergaminho`; preferências de leitura no `localStorage`; o Caderno é uma tabela Supabase com RLS só-do-dono, escrita por Server Actions, e um painel cliente montado no layout `(app)` por um provider de contexto, para continuar aberto entre navegações.

**Tech Stack:** Next.js 16.4 (App Router, Server Actions), React 19.3, Supabase (Postgres + RLS + pgTAP), zod 4, luxon, Tailwind 4, vitest (node; `// @vitest-environment jsdom` por arquivo quando precisa de `localStorage`).

**Spec:** `docs/superpowers/specs/2026-11-21-estudo-continuo-design.md`

## Global Constraints

- Antes de escrever código Next: ler o guia relevante em `node_modules/next/dist/docs/01-app/` (Server Actions, layouts, `searchParams`). AGENTS.md: "This is NOT the Next.js you know".
- Visual existente não muda: só classes/tokens já usados (`font-titulo`, `font-leitura`, `text-ouro`, `text-brasa`, `text-bronze`, `text-pergaminho`, `text-cinza`, `bg-noite`, `bg-carvao`, `border-bronze/30`).
- Todo texto de interface em português do Brasil.
- Sessão por `exigirMembro()` (`lib/sessao.ts`); Server Actions validam com zod e devolvem `{ ok, erro? }` em português; chamadas do cliente passam por `chamarServidor` (`lib/ritual/chamar.ts`).
- Toda tabela com RLS; migrações só somam; estilo de `supabase/migrations/20261119000000_ritual.sql`.
- Fuso da Escola: `America/Sao_Paulo`.
- Naturezas, exatamente: `historico | filosofico | tradicional | simbolico | pratico`; rótulos HISTÓRICO, FILOSÓFICO, TRADICIONAL, SIMBÓLICO, PRÁTICO.
- Limites: página do caderno ≤ 20000 caracteres; post do Fórum ≤ 8000; busca com termo até 50 resultados.
- **Nunca** aplicar migração em produção (`supabase db push`) sem pedir ao membro.

## Review Focus

1. Membro digita e fecha o painel (ou troca de aba, ou o celular bloqueia) antes do debounce → o texto tem de estar salvo. Teste: `criarSalvador` descarrega no `descarregar()` (Task 6).
2. Pergaminho à meia-noite: às 02:00 UTC ainda é o dia anterior em São Paulo → mesma frase da noite. Teste em `fraseDoDia` (Task 3).
3. Caminho ou âncora forjados vindos do cliente (`/biblioteca/textos/../x`, âncora inexistente, capítulo 999) → contexto `null` ou capítulo, nunca título inventado. Testes em `resolverContexto` (Task 6).
4. URL da Biblioteca com filtro inválido (`?natureza=xyz&tipo=foo`) → filtro ignorado, página não quebra. Teste em `lerFiltros` (Task 2).
5. Rascunho offline de página editada em outro aparelho → vira cópia, nada se perde. Teste em `decidirGravacao` (Task 6).

---

### Task 1: Natureza do conteúdo (C4)

**Files:**
- Create: `lib/biblioteca/natureza.ts`, `components/biblioteca/SeloNatureza.tsx`
- Modify: `lib/biblioteca/carregar.ts`, os 12 `content/biblioteca/verbetes/*.md`, os 10 `content/biblioteca/textos/*/obra.md`, fixtures `lib/biblioteca/__fixtures__/verbetes/*.md` e `__fixtures__/textos/liber-al/obra.md`, `app/(app)/biblioteca/v/[slug]/page.tsx`, `app/(app)/biblioteca/textos/[obra]/page.tsx`, `components/biblioteca/CartaoVerbete.tsx`
- Create fixture: `lib/biblioteca/__fixtures__/ruim/textos/natureza-ruim/obra.md` (+ um capítulo mínimo)
- Test: `lib/biblioteca/carregar.test.ts`, `lib/biblioteca/natureza.test.ts`

**Interfaces:**
- Produces: `NATUREZAS` (array `{ slug, rotulo, definicao }` na ordem do Global Constraints), `type Natureza`, `ehNatureza(s: string): s is Natureza`, `rotuloNatureza(n: Natureza): string`. `VerbeteResumo` e `ObraResumo` (e `Texto`) ganham `natureza: Natureza`. `<SeloNatureza natureza={n} />`.

- [ ] **Step 1: Testes que falham**

```ts
// natureza.test.ts
it("cinco naturezas na ordem e com rótulo", () => {
  expect(NATUREZAS.map((n) => n.slug)).toEqual(["historico", "filosofico", "tradicional", "simbolico", "pratico"]);
  expect(rotuloNatureza("filosofico")).toBe("FILOSÓFICO");
  expect(ehNatureza("magico")).toBe(false);
});
// carregar.test.ts (fixtures)
it("verbete e obra trazem a natureza", () => {
  expect(lerVerbete("verdadeira-vontade", FIX)!.natureza).toBe("tradicional");
  expect(listarObras(FIX)[0]!.natureza).toBe("tradicional");
});
it("obra com natureza inválida derruba a leitura", () => {
  expect(() => lerTexto("natureza-ruim", RUIM)).toThrow(/natureza/);
});
it("verbete sem natureza derruba a leitura", () => { /* fixture temporária em os.tmpdir() sem o campo */ expect(...).toThrow(/natureza/); });
```

- [ ] **Step 2:** `npx vitest run lib/biblioteca` → FAIL (`natureza` indefinida).
- [ ] **Step 3: Implementar.** `natureza.ts` com as definições do spec (texto exato da seção C4). Em `carregar.ts`, ler `data.natureza`; se `!ehNatureza` lançar `Error(\`Verbete ${slug}: natureza inválida (...)\`)` / `Obra ${obra}: natureza inválida`, como já é feito para `estante`. Propagar em `listarVerbetes` e `listarObras`.
- [ ] **Step 4: Classificar o conteúdo** (valores fixos, revisados pelo membro no fim):
  - Verbetes: `arvore-da-vida` tradicional · `atman-e-brahman` filosofico · `enki-e-os-me` historico · `golden-dawn` historico · `hermes-trismegisto` historico · `liber-al` tradicional · `o-caibalion` filosofico · `pesagem-do-coracao` simbolico · `popol-vuh` tradicional · `sirius-e-os-dogon` historico · `solve-et-coagula` simbolico · `verdadeira-vontade` tradicional.
  - Livros: `comunidade-secreta` tradicional · `ecos-da-gnose-01/02/03` tradicional · `kybalion` filosofico · `liber-al` tradicional · `numeros-westcott` simbolico · `sefer-yetzirah` tradicional · `tabua-isiaca` simbolico · `textos-taoistas` filosofico.
  - Fixtures: ambos os verbetes e a obra `liber-al` → `tradicional`.
- [ ] **Step 5: `SeloNatureza`** — rótulo no estilo `font-titulo text-[0.72rem] tracking-[0.2em] text-brasa`, dentro de `<details>`; o `<summary>` é o rótulo e o corpo é a definição (funciona sem JS). Usar no verbete (acima do `h1`, ao lado do link da tradição), na ficha do livro (perto do título) e no `CartaoVerbete` (só o rótulo, sem `<details>`, para não aninhar interativo dentro do `Link`: prop `simples`).
- [ ] **Step 6:** `npx vitest run` → todos PASS (o teste de conteúdo real lê tudo e quebraria se faltasse um campo).
- [ ] **Step 7: Commit** `feat(biblioteca): natureza do conteúdo em verbetes e livros`

---

### Task 2: Filtros na busca (C6)

**Files:**
- Modify: `lib/biblioteca/buscar.ts`, `app/(app)/biblioteca/page.tsx`
- Create: `lib/biblioteca/filtros.ts`, `components/biblioteca/FiltrosBiblioteca.tsx`
- Test: `lib/biblioteca/filtros.test.ts`, `lib/biblioteca/buscar.test.ts`

**Interfaces:**
- Consumes: `Natureza`, `ehNatureza` (Task 1); `TRADICOES`.
- Produces: `type FiltrosBusca = { tipo?: "verbete" | "livro" | "texto"; natureza?: Natureza; tradicao?: string }`; `lerFiltros(sp: Record<string, string | string[] | undefined>): FiltrosBusca` (na URL o tipo de trecho é `trecho`, mapeado para `"texto"`); `filtrosAtivos(f): boolean`; `buscarBiblioteca(q, limite = 5, raiz = RAIZ_BIBLIOTECA, filtros: FiltrosBusca = {})`; `listarPorFiltros(filtros, raiz = RAIZ_BIBLIOTECA): ResultadoBusca[]`; `ResultadoBusca` ganha `natureza: Natureza`.

- [ ] **Step 1: Testes que falham**

```ts
// filtros.test.ts
it("lê filtros válidos e mapeia trecho→texto", () => {
  expect(lerFiltros({ tipo: "trecho", natureza: "pratico", tradicao: "egito" })).toEqual({ tipo: "texto", natureza: "pratico", tradicao: "egito" });
});
it("ignora valores inválidos e repetidos", () => {
  expect(lerFiltros({ tipo: "foo", natureza: "xyz", tradicao: "atlantida" })).toEqual({});
  expect(lerFiltros({ natureza: ["pratico", "historico"] })).toEqual({});
});
// buscar.test.ts (fixtures)
it("filtro de tipo deixa só aquele tipo", () => {
  expect(buscarBiblioteca("vontade", 50, FIX, { tipo: "verbete" }).every((r) => r.tipo === "verbete")).toBe(true);
});
it("filtro de tradição tira livros e trechos", () => {
  expect(buscarBiblioteca("vontade", 50, FIX, { tradicao: "thelema" }).every((r) => r.tipo === "verbete")).toBe(true);
});
it("trecho herda a natureza do livro", () => {
  expect(buscarBiblioteca("wilt", 50, FIX, { tipo: "texto" })[0]!.natureza).toBe("tradicional");
});
it("sem termo: só verbetes e livros, em ordem alfabética", () => {
  const r = listarPorFiltros({ natureza: "tradicional" }, FIX);
  expect(r.some((x) => x.tipo === "texto")).toBe(false);
  expect(r.map((x) => x.titulo)).toEqual([...r.map((x) => x.titulo)].sort((a, b) => a.localeCompare(b, "pt")));
});
it("sem termo e tipo=texto: lista vazia", () => {
  expect(listarPorFiltros({ tipo: "texto" }, FIX)).toEqual([]);
});
```

- [ ] **Step 2:** `npx vitest run lib/biblioteca` → FAIL.
- [ ] **Step 3: Implementar** os filtros dentro de `buscarBiblioteca` (pular o laço do tipo excluído; tradição ativa pula livros e trechos) e `listarPorFiltros` reaproveitando a montagem de resultado de verbete/livro (extrair `resultadoDeVerbete` / `resultadoDeLivro` para não duplicar).
- [ ] **Step 4: Página.** `searchParams` passa a ser `Promise<Record<string, string | string[] | undefined>>`. Com termo: `buscarBiblioteca(q, 50, undefined, filtros)`. Sem termo e com filtro: `listarPorFiltros`. Se `filtros.tipo === "texto"` sem termo, mostrar "Digite um termo para buscar dentro dos livros." `FiltrosBiblioteca` (server component) mostra três linhas de links — Tipo · Natureza · Tradição — cada link alterna aquele filtro preservando `q` e os outros; o ativo em `text-ouro`, os demais `text-cinza`. Resultados mostram `SeloNatureza simples`. O `<form>` da `Busca` mantém os filtros ativos via `<input type="hidden">`.
- [ ] **Step 5:** `npx vitest run` → PASS.
- [ ] **Step 6: Commit** `feat(biblioteca): filtros por tipo, natureza e tradição`

---

### Task 3: Pergaminho do dia (C2)

**Files:**
- Create: `content/pergaminho/frases.md`, `lib/pergaminho/frases.ts`, `components/templo/PergaminhoDoDia.tsx`
- Modify: `app/(app)/templo/page.tsx`
- Test: `lib/pergaminho/frases.test.ts`

**Interfaces:**
- Consumes: `lerTexto`, `capituloDaAncora`, `normalizar` (de `lib/biblioteca/buscar.ts`).
- Produces: `type Frase = { texto: string; autor: string; obra: string; link: string }`; `listarFrases(arq?: string): Frase[]`; `fraseDoDia(agora: Date, frases: Frase[]): Frase`.

- [ ] **Step 1: Testes que falham**

```ts
const F = [{ texto: "a", autor: "x", obra: "o", link: "/l" }, { texto: "b", autor: "x", obra: "o", link: "/l" }, { texto: "c", autor: "x", obra: "o", link: "/l" }];
it("mesma frase o dia todo em São Paulo", () => {
  expect(fraseDoDia(new Date("2026-11-21T03:30:00Z"), F)).toEqual(fraseDoDia(new Date("2026-11-22T02:00:00Z"), F)); // 00:30 e 23:00 de 21/11 em SP
});
it("dias seguidos trazem frases diferentes", () => {
  expect(fraseDoDia(new Date("2026-11-21T15:00:00Z"), F)).not.toEqual(fraseDoDia(new Date("2026-11-22T15:00:00Z"), F));
});
// conteúdo real
it("toda frase existe literalmente no trecho apontado", () => {
  const frases = listarFrases();
  expect(frases.length).toBeGreaterThanOrEqual(60);
  for (const f of frases) {
    const m = f.link.match(/^\/biblioteca\/textos\/([a-z0-9-]+)\/(\d+)#(.+)$/)!;
    const t = lerTexto(m[1]!)!;
    const secao = t.capitulos[Number(m[2]) - 1]!.secoes.find((s) => s.ancora === m[3])!;
    for (const pedaco of f.texto.split("…").map((p) => normalizar(p).trim()).filter(Boolean))
      expect(normalizar(secao.traducao), f.link).toContain(pedaco);
  }
});
it("nenhuma obra passa de 15 frases e ao menos 6 obras aparecem", () => { ... });
```

- [ ] **Step 2:** `npx vitest run lib/pergaminho` → FAIL.
- [ ] **Step 3: Implementar.** `frases.md` = frontmatter `frases:` (lista de `{ texto, autor, obra, link }`), sem corpo. `fraseDoDia`: dias desde 1970-01-01 no fuso `America/Sao_Paulo` (luxon `DateTime.fromJSDate(agora).setZone(...).startOf("day")`), módulo `frases.length`.
- [ ] **Step 4: Curar ≥ 60 frases** das traduções da Escola, cada uma ≤ 280 caracteres, com reticências `…` só para cortes internos; `obra` é o título curto ("O Caibalion", "Liber AL vel Legis", "Sefer Yetzirah"…); `autor` igual ao do `obra.md`. Preferir frases que se sustentam sozinhas.
- [ ] **Step 5: Componente** `PergaminhoDoDia` (server): `Painel` com rótulo `PERGAMINHO DO DIA` (`font-titulo text-[0.78rem] tracking-[0.22em] text-brasa`), frase em `font-leitura text-xl italic`, "— autor, *obra*" e link "Ler no livro". No Templo, logo após o `<header>`, antes do `CartaoRitual`.
- [ ] **Step 6:** `npx vitest run` → PASS.
- [ ] **Step 7: Commit** `feat(templo): pergaminho do dia com frases da Biblioteca`

---

### Task 4: Retomar estudos (C1)

**Files:**
- Modify: `lib/biblioteca/preferencias.ts`, `app/(app)/biblioteca/v/[slug]/page.tsx`, `app/(app)/templo/page.tsx`
- Create: `components/biblioteca/RegistrarVerbete.tsx`, `components/templo/RetomarEstudos.tsx`
- Test: `lib/biblioteca/preferencias.test.ts`

**Interfaces:**
- Produces: `gravarProgresso(obra, { cap, ancora })` passa a gravar `em: Date.now()`; `lerProgresso(obra)` continua devolvendo `{ cap, ancora }` (contrato atual, usado por `ContinuarLeitura` e pela Task 7); `listarProgressos(): { obra: string; cap: number; ancora: string; em: number }[]` (mais recente primeiro; sem `em` → 0); `gravarUltimoVerbete(slug: string)`; `lerUltimoVerbete(): { slug: string; em: number } | null`.

- [ ] **Step 1: Testes que falham** (jsdom, padrão do arquivo)

```ts
it("lista progressos do mais recente ao mais antigo; antigo sem data vai ao fim", () => {
  localStorage.setItem("anubis:progresso:velho", JSON.stringify({ cap: 1, ancora: "I-1" }));
  vi.spyOn(Date, "now").mockReturnValue(1000); gravarProgresso("kybalion", { cap: 3, ancora: "III-2" });
  vi.spyOn(Date, "now").mockReturnValue(2000); gravarProgresso("liber-al", { cap: 1, ancora: "I-40" });
  expect(listarProgressos().map((p) => p.obra)).toEqual(["liber-al", "kybalion", "velho"]);
});
it("lerProgresso mantém o formato antigo", () => {
  gravarProgresso("liber-al", { cap: 2, ancora: "II-3" });
  expect(lerProgresso("liber-al")).toEqual({ cap: 2, ancora: "II-3" });
});
it("guarda o último verbete", () => {
  vi.spyOn(Date, "now").mockReturnValue(5);
  gravarUltimoVerbete("golden-dawn");
  expect(lerUltimoVerbete()).toEqual({ slug: "golden-dawn", em: 5 });
});
it("chave corrompida não quebra", () => {
  localStorage.setItem("anubis:progresso:x", "{oops");
  expect(listarProgressos()).toEqual([]);
});
```

- [ ] **Step 2:** FAIL → **Step 3:** implementar (chave do verbete: `anubis:ultimo-verbete`).
- [ ] **Step 4: Componentes.** `RegistrarVerbete({ slug })`: `useEffect` → `gravarUltimoVerbete`; renderiza `null`; incluído na página do verbete. `RetomarEstudos({ obras, verbetes })` com `obras: Record<string, { titulo: string; capitulos: number }>` e `verbetes: Record<string, string>` (slug→título) vindos do servidor; lê com `useSyncExternalStore` (como `ContinuarLeitura`); ignora obra/verbete que não existe no mapa ou `cap > capitulos`; mostra até dois links: o livro mais recente ("Continuar *O Caibalion* · cap. 3") → `/biblioteca/textos/<obra>/<cap>#<ancora>`, e o último verbete → `/biblioteca/v/<slug>`. Nada → `null`. No Templo, logo após o `CartaoRitual`, com rótulo `RETOMAR ESTUDOS`.
- [ ] **Step 5:** `npx vitest run` → PASS. **Step 6: Commit** `feat(templo): retomar estudos de onde parou`

---

### Task 5: Caderno — banco

**Files:**
- Create: `supabase/migrations/20261121000000_caderno.sql`, `supabase/tests/caderno.test.sql`
- Modify: `lib/perfil/exportar.ts`, `lib/perfil/exportar.test.ts`, `app/api/perfil/exportar/route.ts`

**Interfaces:**
- Produces: tabela `public.caderno_paginas (id uuid pk, user_id uuid not null → profiles on delete cascade, texto text not null default '' check (char_length(texto) <= 20000), contexto jsonb, criado_em timestamptz not null default now(), atualizado_em timestamptz not null default now())`; trigger `before update` que põe `atualizado_em = now()`; `DadosExportacao.caderno: Linha[]` e chave `caderno` na exportação.

- [ ] **Step 1: pgTAP que falha** — `caderno.test.sql` no padrão de `ritual.test.sql` (usuários A, B e admin). Assertivas:
  - A insere página própria; A lê só as suas (count = 1 mesmo com página de B semeada);
  - B não lê, não altera (`update` afeta 0 linhas) e não apaga a página de A;
  - admin (`papel = 'admin'`) também não lê a de A;
  - A não insere com `user_id` de B (`throws_ok`);
  - A não altera `contexto` nem `user_id` (sem privilégio de coluna → `throws_ok`);
  - texto com 20001 caracteres é rejeitado;
  - `atualizado_em` muda no update;
  - anon não lê nada;
  - apagar a conta de A remove as páginas.
- [ ] **Step 2: Migração.** RLS com quatro policies nomeadas (`caderno: dono lê|escreve|edita|arranca`), todas `user_id = auth.uid()` (insert/update com `with check`); `revoke all ... from anon, authenticated`; `grant select, insert, delete` e `grant update (texto)` a `authenticated`. Índices `(user_id, criado_em desc)` e `(user_id, (contexto->>'tipo'), (contexto->>'slug'))`.
- [ ] **Step 3: Rodar.** Se `docker info` funcionar: `npx supabase start && npx supabase test db` → todos os testes `ok`. Sem Docker: registrar no relatório final que a RLS **não foi executada** e pedir ao membro como quer validar (Docker local ou banco de teste). Nunca `db push` sem pedir.
- [ ] **Step 4: Exportação.** Teste em `exportar.test.ts`: `caderno: [{ id: "k1", user_id: EU }, { id: "k2", user_id: "outro" }]` → `e.caderno` tem só `k1`, e a lista de chaves passa a terminar com `"caderno"`. Implementar e consultar `caderno_paginas` na rota.
- [ ] **Step 5:** `npx vitest run` → PASS. **Step 6: Commit** `feat(caderno): tabela particular com RLS e exportação`

---

### Task 6: Caderno — lógica (contexto, gravação, rascunho, salvador)

**Files:**
- Create: `lib/caderno/tipos.ts`, `lib/caderno/contexto.ts`, `lib/caderno/gravacao.ts`, `lib/caderno/rascunho.ts`, `lib/caderno/salvador.ts`, `lib/caderno/acoes.ts`, `lib/caderno/consultas.ts`
- Test: `lib/caderno/contexto.test.ts`, `gravacao.test.ts`, `rascunho.test.ts` (jsdom), `salvador.test.ts`

**Interfaces:**
- Consumes: `lerVerbete`, `lerTexto`, `capituloDaAncora`, `RAIZ_BIBLIOTECA`; `exigirMembro`.
- Produces:
  - `type ContextoPagina = { tipo: "verbete" | "livro" | "capitulo" | "trecho"; slug: string; cap?: number; ancora?: string; titulo: string; href: string }`
  - `type PaginaCaderno = { id: string; texto: string; contexto: ContextoPagina | null; criado_em: string; atualizado_em: string }`
  - `resolverContexto(caminho: string, ancora: string | null, raiz = RAIZ_BIBLIOTECA): ContextoPagina | null`
  - `decidirGravacao(existente: { texto: string; atualizado_em: string } | null, e: { texto: string; saindo: boolean; rascunhoDe: string | null }): "inserir" | "atualizar" | "remover" | "copiar" | "nada"`
  - `type Rascunho = { id: string; texto: string; caminho: string | null; ancora: string | null; conhecidaEm: string | null; em: number }`; `guardarRascunho(r)`, `lerRascunhos(): Rascunho[]`, `apagarRascunho(id)`; chave `anubis:caderno:rascunho:<id>`
  - `criarSalvador(salvar: (texto: string) => Promise<void>, atrasoMs = 1000): { mudou(texto: string): void; descarregar(): Promise<void> }`
  - Server Actions (`"use server"`): `listarPaginas(): Promise<PaginaCaderno[]>` (ordem `criado_em` asc); `salvarPagina(e: { id: string; texto: string; caminho: string | null; ancora: string | null; saindo: boolean; rascunhoDe: string | null }): Promise<{ ok: true; pagina: PaginaCaderno | null; copia?: PaginaCaderno } | { ok: false; erro: string }>`; `arrancarPagina(id: string): Promise<{ ok: boolean; erro?: string }>`
  - Consultas (server): `notasSobreVerbete(supabase, slug)`, `notasSobreObra(supabase, obra, cap?: number)` → `PaginaCaderno[]` (casam `tipo` + `slug`; capítulo casa `tipo in (capitulo, trecho)` e `cap`)

- [ ] **Step 1: Testes que falham** (fixtures em `lib/biblioteca/__fixtures__`: verbete `verdadeira-vontade`, obra `liber-al` com âncoras `I-1`, `I-40`)

```ts
// contexto.test.ts
it("verbete", () => expect(resolverContexto("/biblioteca/v/verdadeira-vontade", null, FIX)).toMatchObject({ tipo: "verbete", slug: "verdadeira-vontade", href: "/biblioteca/v/verdadeira-vontade" }));
it("trecho com âncora válida", () => expect(resolverContexto("/biblioteca/textos/liber-al/1", "I-40", FIX)).toMatchObject({ tipo: "trecho", slug: "liber-al", cap: 1, ancora: "I-40", href: "/biblioteca/textos/liber-al/1#I-40" }));
it("âncora de outro capítulo ou inexistente vira capítulo", () => expect(resolverContexto("/biblioteca/textos/liber-al/1", "ZZ-9", FIX)).toMatchObject({ tipo: "capitulo", cap: 1 }));
it("ficha do livro", () => expect(resolverContexto("/biblioteca/textos/liber-al", null, FIX)?.tipo).toBe("livro"));
it.each(["/templo", "/biblioteca/textos/liber-al/999", "/biblioteca/textos/../etc/1", "/biblioteca/v/NAO-EXISTE", "https://x.dev/biblioteca/v/verdadeira-vontade"])("sem contexto: %s", (c) => expect(resolverContexto(c, null, FIX)).toBeNull());
// gravacao.test.ts
const S = { texto: "velho", atualizado_em: "2026-11-21T10:00:00Z" };
it("nova com texto insere; nova vazia não faz nada", () => {
  expect(decidirGravacao(null, { texto: "oi", saindo: false, rascunhoDe: null })).toBe("inserir");
  expect(decidirGravacao(null, { texto: "  ", saindo: true, rascunhoDe: null })).toBe("nada");
});
it("existente vazia: mantém enquanto aberta, remove ao sair", () => {
  expect(decidirGravacao(S, { texto: "", saindo: false, rascunhoDe: null })).toBe("atualizar");
  expect(decidirGravacao(S, { texto: "", saindo: true, rascunhoDe: null })).toBe("remover");
});
it("rascunho de versão já superada vira cópia; em dia, atualiza", () => {
  expect(decidirGravacao(S, { texto: "offline", saindo: false, rascunhoDe: "2026-11-21T09:00:00Z" })).toBe("copiar");
  expect(decidirGravacao(S, { texto: "offline", saindo: false, rascunhoDe: "2026-11-21T10:00:00Z" })).toBe("atualizar");
});
// salvador.test.ts (vi.useFakeTimers)
it("agrupa digitação e salva uma vez depois do atraso", async () => { /* 3× mudou → avança 1000 ms → salvar chamado 1× com o último texto */ });
it("descarregar salva já o pendente e não salva de novo depois", async () => { /* mudou("x"); await descarregar(); salvar 1×; avança 5000 → ainda 1× */ });
it("descarregar sem pendência não chama salvar", async () => { ... });
// rascunho.test.ts
it("guarda, lista e apaga rascunhos; chave corrompida é ignorada", () => { ... });
```

- [ ] **Step 2:** `npx vitest run lib/caderno` → FAIL.
- [ ] **Step 3: Implementar.** `resolverContexto` só aceita caminho relativo casando `^/biblioteca/v/([a-z0-9-]+)$`, `^/biblioteca/textos/([a-z0-9-]+)$` ou `^/biblioteca/textos/([a-z0-9-]+)/(\d+)$`; título de trecho/capítulo = título curto da obra (parte antes de " (") + " " + `ancora.replace("-", ":")` ou "· cap. N". `salvarPagina`: zod (`id` uuid, `texto` ≤ 20000, `caminho`/`ancora` ≤ 300), lê a existente do dono, aplica `decidirGravacao`; `inserir` grava `contexto = resolverContexto(caminho, ancora)`; `copiar` insere com `crypto.randomUUID()` e o mesmo contexto da existente, texto prefixado por "(cópia guardada neste aparelho)\n\n"; `remover` apaga. Erros → "Não consegui guardar a página.".
- [ ] **Step 4:** `npx vitest run` → PASS. **Step 5: Commit** `feat(caderno): contexto, gravação e rascunho offline`

---

### Task 7: Caderno — lápis e painel

**Files:**
- Create: `components/caderno/CadernoProvider.tsx` (contexto + painel), `components/caderno/Lapis.tsx`, `components/caderno/PainelCaderno.tsx`, `components/caderno/AbrirNoCaderno.tsx`
- Modify: `app/(app)/layout.tsx`

**Interfaces:**
- Consumes: Task 6 (`listarPaginas`, `salvarPagina`, `arrancarPagina`, `criarSalvador`, rascunho), `lerProgresso` (Task 4), `chamarServidor`.
- Produces: `useCaderno(): { aberto: boolean; abrir(idPagina?: string): void; fechar(): void }`; `<AbrirNoCaderno id={...}>children</AbrirNoCaderno>` (botão cliente que abre o painel naquela página, para uso nas Tasks 8).

- [ ] **Step 1: Ler** `node_modules/next/dist/docs/01-app/` sobre layouts e Server Actions chamadas de componentes cliente.
- [ ] **Step 2: Layout.** `CadernoProvider` envolve o conteúdo de `LayoutMembro`. Lápis: celular `fixed top-2 right-14 z-30 md:hidden` ao lado do sino (mesmas classes `h-9 w-9 justify-center rounded-full bg-noite/70`); computador `fixed top-4 right-6 z-30 hidden md:flex`. Ícone SVG de lápis no traço do sino (`strokeWidth 1.4`, 20 px), `aria-label="Abrir caderno"`, `aria-expanded`.
- [ ] **Step 3: Painel.** `role="dialog" aria-label="Caderno"`, `z-50`. Celular: `fixed inset-x-0 bottom-0 h-[60dvh]` subindo de baixo, com fundo escurecido clicável que fecha; computador: `fixed top-0 right-0 h-dvh w-[420px]` deslizando da direita, sem fundo escurecido. Papel: fundo pergaminho claro com pauta em CSS (`repeating-linear-gradient`) e texto escuro em `font-leitura` — só cores já existentes no tema. Cabeçalho da página: data "21 de novembro de 2026 · 23h40" (luxon, pt-BR) e, se houver, "escrita em: <título>" como link. Corpo: `<textarea>` sem borda, ocupa a página, `maxLength={20000}`. Rodapé: `‹ anterior` · `Nova página` · `próxima ›`, menu com "Levar ao Fórum", "Arrancar página", "Todas as páginas" (`/selo/caderno`), e o indicador "salvando… / salvo / sem conexão — guardado neste aparelho".
- [ ] **Step 4: Comportamento.** Ao abrir: `listarPaginas()`, depois sobe rascunhos locais (`salvarPagina` com `rascunhoDe = conhecidaEm`), e mostra a última página (ou a `idPagina` pedida; ou uma em branco se não há nenhuma). Página em branco recebe `crypto.randomUUID()` e guarda `caminho = usePathname()` e `ancora = location.hash.slice(1) || lerProgresso(obra)?.ancora` (só quando o `cap` do progresso é o do caminho) no momento em que é criada. Cada digitação: `salvador.mudou` + `guardarRascunho`; sucesso apaga o rascunho; falha mantém e mostra "sem conexão". `descarregar()` (com `saindo: true`) ao fechar, ao folhear, em "Nova página" e em `visibilitychange → hidden`. Esc fecha. Foco vai ao `textarea` ao abrir e volta ao lápis ao fechar. Dica: se o caminho atual é da Biblioteca e o contexto da página aberta é outro, mostrar "Você está em *X* — começar uma página aqui?" (título montado no cliente a partir do `document.title`, só para a dica; o contexto gravado é sempre o do servidor). "Arrancar página" usa `confirm("Arrancar esta página? Não dá para desfazer.")`. "Levar ao Fórum" descarrega e navega para `/forum/novo?de=<id>`.
- [ ] **Step 5:** `npx vitest run` e `npx tsc --noEmit` → PASS. `npm run lint` sem erros novos.
- [ ] **Step 6: Commit** `feat(caderno): lápis no topo e painel em forma de livro`

---

### Task 8: Caderno — integrações

**Files:**
- Create: `components/caderno/NotasSobreIsto.tsx`, `app/(app)/selo/caderno/page.tsx`
- Modify: `app/(app)/biblioteca/v/[slug]/page.tsx`, `app/(app)/biblioteca/textos/[obra]/[cap]/page.tsx`, `app/(app)/biblioteca/textos/[obra]/page.tsx`, `app/(app)/selo/page.tsx`, `app/(app)/forum/novo/page.tsx`, `components/forum/Editor.tsx`

**Interfaces:**
- Consumes: `notasSobreVerbete`, `notasSobreObra` (Task 6); `AbrirNoCaderno` (Task 7).

- [ ] **Step 1: `NotasSobreIsto({ paginas })`** (server): nada se vazio; senão seção "SUAS NOTAS SOBRE ISTO" (mesmo estilo do "FONTES" do verbete) com data e as duas primeiras linhas de cada página, cada uma num `AbrirNoCaderno`. No verbete (`notasSobreVerbete`), no capítulo (`notasSobreObra(obra, cap)`) e na ficha (`notasSobreObra(obra)`); essas páginas passam a chamar `exigirMembro()` para ter o cliente Supabase.
- [ ] **Step 2: `/selo/caderno`.** Título "Meu caderno", lista de todas as páginas (mais recentes primeiro): data, contexto, primeiras linhas, cada item `AbrirNoCaderno`. Vazio: "Seu caderno está em branco. Toque no lápis, no alto da tela, para começar." Link "Meu caderno" no Selo, junto aos outros atalhos.
- [ ] **Step 3: Fórum.** `searchParams` ganha `de?: string`; se `de` é uuid, busca a página do membro (RLS) e passa `inicial={{ tipo: "reflexao", texto: pagina.texto }}` **sem** o corte de 2000 (o corte continua só para `?texto=`). `Editor`: se o texto inicial passar de 8000, mostrar acima do campo "O Fórum aceita até 8000 caracteres — corte antes de publicar." e contador `n/8000`.
- [ ] **Step 4:** `npx vitest run`, `npx tsc --noEmit`, `npm run lint` → OK. **Step 5: Commit** `feat(caderno): notas na biblioteca, índice no Selo e levar ao Fórum`

---

### Task 9: Verificação no navegador e revisão do membro

- [ ] **Step 1:** `npm run build` → sem erros.
- [ ] **Step 2:** Subir o dev server pelo `preview_start` (configurar `.claude/launch.json` com `npm run dev`) e conferir em 375 px e em desktop: lápis ao lado do sino sem cobrir nada; abrir, escrever, navegar Templo → Biblioteca com o painel aberto, fechar, reabrir na mesma página; "Nova página" num capítulo grava "escrita em: …"; "Suas notas sobre isto" aparece no capítulo; "Levar ao Fórum" preenche o editor; Pergaminho e Retomar estudos no Templo; filtros na Biblioteca com e sem termo. (Escrita real no caderno depende do banco com a migração: se não houver banco de teste, verificar só a interface e dizer o que ficou sem verificar.)
- [ ] **Step 3:** Enviar ao membro capturas (SendUserFile) e a tabela de naturezas da Task 1 para revisão.
- [ ] **Step 4:** Atualizar `docs/pack-correcoes.md` (C1, C2, C4, C6, C12 → feito, com os commits). Commit `docs: pack — lote estudo contínuo feito`.
