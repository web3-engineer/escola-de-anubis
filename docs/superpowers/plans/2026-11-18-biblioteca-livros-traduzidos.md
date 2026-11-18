# Biblioteca: livros traduzidos com leitor em pergaminho e voz — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** pôr na Biblioteca livros esotéricos que só existem em inglês, traduzidos pela Escola. O leitor é por capítulo, em pergaminho, com A−/A+ e original sob demanda. A narração usa a voz Leda (Gemini-TTS no Vertex), gerada por parágrafo e guardada no Supabase. Começa pela onda 1 de traduções.

**Arquitetura:**
- Os livros continuam como arquivos em `content/biblioteca/textos/<obra>/`: um `obra.md` e um arquivo por capítulo com `secoes: [{ancora, original, traducao}]`, lidos por `lib/biblioteca/carregar.ts`. Os metadados ganham `estante`, `resumo` e `serie`.
- A leitura vai para `/biblioteca/textos/[obra]/[cap]`.
- A voz é uma rota `GET /api/voz/[obra]/[ancora]`:
  1. monta o texto do próprio conteúdo;
  2. procura o MP3 no bucket privado `voz`;
  3. se não achar, sintetiza com o código adaptado da Zaeon, comprime com `@breezystack/lamejs` e grava;
  4. no fim, redireciona para uma URL assinada.
- O espaço e o tráfego do bucket são controlados por tabelas.
- A tradução roda fora do app: limpeza e segmentação por script, workflow de agentes (traduz → revisa) e o conferente, que também roda no vitest.

**Pilha:** Next 16.4 (App Router, React 19.3), Supabase (Postgres, Storage), Vercel, vitest + jsdom, gray-matter, `google-auth-library` (novo), `@breezystack/lamejs` (novo).

**Desenho:** `docs/superpowers/specs/2026-11-18-biblioteca-livros-traduzidos-design.md`. Leia junto com este plano.

## Regras gerais

- **Domínio público:** autor e tradutor inglês mortos antes de 1956, e edição inglesa anterior a 1931. Traduzir sempre do texto da edição original, sem prefácios modernos e sem o apêndice de Gilbert Murray.
- **Âncoras:**
  - formato `<capítulo>-<n>`; em obra com partes, `<parte>.<capítulo>-<n>`. Exemplos: `III-14`, `2.III-14`;
  - únicas na obra;
  - imutáveis depois de publicadas.
- **Aviso em toda ficha:** "Original em domínio público. Tradução da Escola (feita com IA e revisada), não oficial." O autor original é sempre creditado.
- **As 8 estantes, nesta ordem:**
  - `egito` = "Egito e Mesopotâmia"
  - `hermetismo` = "Hermetismo, gnose e mistérios"
  - `alquimia` = "Alquimia e Rosa-Cruz"
  - `cabala` = "Cabala, número e cor"
  - `magia` = "Magia e adivinhação"
  - `oriente` = "Oriente"
  - `sonhos` = "Sonhos, consciência e o invisível"
  - `populares` = "Tradições populares e xamanismo"
- **Estantes dos textos atuais:** `kybalion` → `hermetismo`, `sefer-yetzirah` → `cabala`, `liber-al` → `magia`.
- **Voz:**
  - Leda (`GEMINI_VOICES` id `leda`, nome prebuilt `Leda`), modelo `process.env.GEMINI_TTS_MODEL || "gemini-2.5-flash-tts"`;
  - credenciais `GOOGLE_CREDENTIALS` ou `GOOGLE_PROJECT_ID` + `GOOGLE_CLIENT_EMAIL` + `GOOGLE_PRIVATE_KEY`, e `GOOGLE_LOCATION`, copiadas da Zaeon. Nunca imprimir os valores;
  - MP3 mono a 40 kbps, a partir de PCM de 24 kHz.
- **Limites da voz (env, com estes padrões):**
  - `VOZ_TETO_MB=700`
  - `VOZ_ALVO_MB=600`
  - `VOZ_TRAFEGO_MB=4500` por mês
  - `VOZ_POR_MINUTO=20`
  - `VOZ_POR_DIA=600` (só sínteses novas)
- **Tamanhos de letra:** 5 níveis, `[16, 18, 20, 23, 26]` px, padrão no índice 2.
- **Chaves de `localStorage`:** `anubis:letra` e `anubis:progresso:<obra>`.
- **Velocidades:** `[1, 1.25, 1.5]`.
- **Estilo do código:** linhas longas (sem Prettier), nomes em português, como no resto do repo. `tsc`, `vitest` e `next build` verdes a cada commit.

## O que revisar com atenção

1. **Links antigos com âncora** (`/biblioteca/textos/liber-al#I-40`, usados nos verbetes e na busca) precisam cair no versículo certo dentro da página do capítulo. → Tarefa 3.
2. **Parágrafo que fica vazio para a fala** (só `[hieróglifo]`, ou uma nota vazia) não pode chamar o TTS. O player pula para o próximo. → Tarefas 6 e 9.
3. **Parágrafo maior que o limite do TTS** é dividido por frase e vira um MP3 contínuo. → Tarefa 6.
4. **Quem não é membro, ou a âncora não existe:** 401/404 sem sintetizar nada. **Membro estourando a cota ou tráfego do mês esgotado:** resposta com `usarVozSimples`, e o cliente cai na voz do navegador. → Tarefas 8 e 9.
5. **`localStorage` indisponível** (aba anônima, bloqueio): o leitor funciona com a letra padrão e sem progresso, sem quebrar. → Tarefa 4.

---

### Tarefa 1: Metadados de livro e estantes

**Arquivos:**
- Criar: `lib/biblioteca/estantes.ts`
- Modificar: `lib/biblioteca/carregar.ts` (tipo `Texto`, `lerTexto`, `listarObras`)
- Modificar: `content/biblioteca/textos/{kybalion,liber-al,sefer-yetzirah}/obra.md` (adicionar `estante` e `resumo`)
- Modificar os fixtures: `lib/biblioteca/__fixtures__/textos/liber-al/obra.md`
- Teste: `lib/biblioteca/carregar.test.ts`

**Interfaces:**
- Produz:
  - `ESTANTES: readonly { slug: EstanteSlug; nome: string }[]`
  - `type EstanteSlug = "egito" | "hermetismo" | "alquimia" | "cabala" | "magia" | "oriente" | "sonhos" | "populares"`
- `Texto` ganha: `estante: EstanteSlug`, `resumo: string`, `edicao?: string`, `avisoEditorial?: string` (vem do front-matter `aviso_editorial`), `paginasAprox?: number`, `serie?: string`, `ordem?: number`, `capitulos: { n: number; titulo: string; secoes: Secao[] }[]`. O `n` começa em 1, na ordem dos arquivos.
- `listarObras()` devolve `{ obra, titulo, autor, ano, tradutor?, estante, resumo, serie?, ordem? }[]`.
- Produz também `capituloDaAncora(t: Texto, ancora: string): number | null`.

- [ ] **Passo 1: testes que falham** em `carregar.test.ts`:
  - `lerTexto("liber-al", FIX)!.estante === "magia"`;
  - o `resumo` não está vazio;
  - `capitulos[0].n === 1`;
  - `capituloDaAncora(t, "I-40") === 1`;
  - `capituloDaAncora(t, "Z-9") === null`;
  - um `obra.md` com `estante: "inexistente"` faz `lerTexto` lançar um `Error` que contém `estante`.
- [ ] **Passo 2:** `npx vitest run lib/biblioteca/carregar.test.ts`. Esperado: FALHA.
- [ ] **Passo 3: implementar.** Validar `estante` contra `ESTANTES` e lançar erro se for inválida: um livro sem estante não pode publicar.
- [ ] **Passo 4:** rodar o vitest inteiro. Esperado: PASSA, incluindo `conteudo.test.ts`.
- [ ] **Passo 5:** commit `feat(biblioteca): estantes e metadados de livro`.

### Tarefa 2: Glossário e conferente

**Arquivos:**
- Criar:
  - `docs/biblioteca/glossario.md`: para os agentes. Tabela termo EN → PT, guia de estilo e a regra das notas.
  - `lib/biblioteca/proibidos.ts`
  - `lib/biblioteca/conferir.ts`
  - `lib/biblioteca/conferir.test.ts`
- Modificar: `lib/biblioteca/conteudo.test.ts`

**Interfaces:**
- Produz:
  - `PROIBIDOS: { termo: RegExp; use: string }[]`. Comece com `/\bTot\b/` → "Thoth", `/\bo Tudo\b/` → "o Todo", `/\bThrice-Greatest\b/` → "Três Vezes Grande".
  - `type Problema = { ancora: string; tipo: "vazio" | "proporcao" | "proibido" | "ancora"; detalhe: string }`
  - `conferirObra(t: Texto, faixa?: { min: number; max: number }): Problema[]`

- [ ] **Passo 1: testes que falham.** Cada caso aponta o problema com o `tipo` indicado:

  | Caso | Tipo |
  |---|---|
  | seção com `traducao: ""` | `vazio` |
  | tradução com 10% do tamanho do original | `proporcao` |
  | "Tot" na tradução | `proibido` |
  | âncora repetida | `ancora` |

  Os três textos reais devem dar `[]`.
- [ ] **Passo 2:** rodar. Esperado: FALHA.
- [ ] **Passo 3: implementar.**
  - A proporção é `traducao.length / original.length`, só em seções com o original acima de 80 caracteres.
  - Faixa padrão: `{ min: 0.8, max: 1.8 }`. Calibrar nos três textos reais; se algum cair fora, ajustar a faixa e anotar o valor no glossário.
  - Seções `nota-<n>` só são checadas quanto a vazio.
- [ ] **Passo 4:** em `conteudo.test.ts`, `for (const o of listarObras()) expect(conferirObra(lerTexto(o.obra)!), o.obra).toEqual([])`. Rodar o vitest. Esperado: PASSA.
- [ ] **Passo 5:** commit `feat(biblioteca): glossário e conferente das traduções`.

### Tarefa 3: Rotas por capítulo e ficha com sumário

**Arquivos:**
- Criar: `app/(app)/biblioteca/textos/[obra]/[cap]/page.tsx`
- Criar: `components/biblioteca/IrParaAncora.tsx`
- Modificar: `app/(app)/biblioteca/textos/[obra]/page.tsx` (vira a ficha com o sumário)
- Modificar: `lib/biblioteca/buscar.ts` (o `href` do texto passa a ser `/biblioteca/textos/<obra>/<cap>#<ancora>`)
- Modificar: `lib/biblioteca/buscar.test.ts` e `conteudo.test.ts` (a expectativa de `I-40` vira `/biblioteca/textos/liber-al/1#I-40`)

**Interfaces:**
- Consome: `lerTexto` e `capituloDaAncora` (Tarefa 1).
- Produz:
  - `IrParaAncora({ obra, mapa }: { obra: string; mapa: Record<string, number> })`: componente de cliente; se `location.hash` existe no mapa, faz `router.replace(\`/biblioteca/textos/${obra}/${mapa[hash]}#${hash}\`)`.
  - A página `[cap]` renderiza `<LeitorLivro …/>` (Tarefa 4). Até a Tarefa 4 existir, usa o `Leitor` atual com um capítulo só.

- [ ] **Passo 1:** atualizar as expectativas de `href` nos testes de busca. Rodar. Esperado: FALHA.
- [ ] **Passo 2:** implementar o `href` em `buscar.ts`. Rodar. Esperado: PASSA.
- [ ] **Passo 3: ficha.**
  - Título, autor, ano, `edicao`, estante, `resumo`, `avisoEditorial` (destacado), aviso de tradução e link para a fonte.
  - Sumário com os capítulos (`/biblioteca/textos/<obra>/<n>`) e o botão "Continuar de onde parei", lido do `localStorage` por um componente de cliente pequeno. Só aparece se houver progresso.
  - `<IrParaAncora>`.
- [ ] **Passo 4: página do capítulo.**
  - `notFound()` se `cap` não for um inteiro de 1 até o número de capítulos.
  - Links para o capítulo anterior, o próximo e o sumário.
  - `generateMetadata` com o título "<capítulo> · <obra>".
- [ ] **Passo 5:** `npx next build`. Esperado: sucesso. Depois, abrir `/biblioteca/textos/liber-al#I-40` no dev e conferir que cai em `/1#I-40`.
- [ ] **Passo 6:** commit `feat(biblioteca): leitura por capítulo e ficha com sumário`.

### Tarefa 4: Leitor em pergaminho

**Arquivos:**
- Criar:
  - `lib/biblioteca/preferencias.ts`
  - `lib/biblioteca/preferencias.test.ts`
  - `components/biblioteca/LeitorLivro.tsx`
  - `components/biblioteca/ControleLetra.tsx`
- Modificar:
  - `app/globals.css`: classes `.pergaminho` e `.pergaminho-texto`, mais a variável `--letra`.
  - a página `[cap]`: trocar o `Leitor` pelo `LeitorLivro`.
- Apagar: `components/biblioteca/Leitor.tsx`, quando nada mais o importar.

**Interfaces:**
- Produz, em `preferencias.ts`:
  - `TAMANHOS_LETRA = [16, 18, 20, 23, 26] as const`
  - `lerNivelLetra(): number`: devolve 0..4 e cai no 2 se o `localStorage` falhar ou o valor for inválido
  - `gravarNivelLetra(n: number): void`
  - `lerProgresso(obra: string): { cap: number; ancora: string } | null`
  - `gravarProgresso(obra: string, p: { cap: number; ancora: string }): void`

  Todas engolem exceções do `localStorage`.
- Produz:
  - `ROTEIRO_LETRA: string`, um script inline que aplica `--letra` antes da pintura.
  - `LeitorLivro({ obra, cap, titulo, secoes }: { obra: string; cap: number; titulo: string; secoes: Secao[] })`
  - `data-ancora-ativa` no `<li>` que a voz estiver lendo (a Tarefa 9 controla isso via prop `ativa?: string`).

- [ ] **Passo 1: testes que falham** em `preferencias.test.ts` (jsdom):
  - o padrão é 2;
  - `gravarNivelLetra(4)` e depois `lerNivelLetra()` dá `4`;
  - o valor `"9"` gravado vira 2;
  - progresso salvo e lido de volta;
  - com `localStorage.getItem` lançando erro, `lerNivelLetra()` dá 2 e `lerProgresso("x")` dá `null`.
- [ ] **Passo 2:** rodar. Esperado: FALHA. **Passo 3:** implementar. **Passo 4:** rodar. Esperado: PASSA.
- [ ] **Passo 5: `LeitorLivro`.**
  - Página `.pergaminho`: creme envelhecido (`#efe2c4` → `#e2d0a8`) em gradiente, com ruído sutil em SVG embutido; tinta sépia `#3b2a1a`; borda e sombra queimadas.
  - O texto da tradução vai em `font-leitura`, com `font-size: var(--letra)` e `line-height` 1.7.
  - Tocar no parágrafo ou no ícone "EN" abre o original em tipo 0,85em, com `lang="en"`.
  - No desktop, um interruptor "Original ao lado" põe as duas colunas.
  - `IntersectionObserver` grava o progresso da âncora visível, com debounce de 1 s.
  - O `ControleLetra` (A−/A+) fica fixo no topo do leitor e atualiza `--letra` e o `localStorage`.
  - O script `ROTEIRO_LETRA` vai num `<script dangerouslySetInnerHTML>` na página do capítulo.
- [ ] **Passo 6:** `tsc` + vitest + build. No dev, conferir A+ persistindo depois de recarregar, sem piscar, e o original abrindo. Contraste do texto ≥ 4.5:1 (medir com `javascript_tool`).
- [ ] **Passo 7:** commit `feat(biblioteca): leitor em pergaminho com A−/A+ e original sob demanda`.

### Tarefa 5: Biblioteca por estantes e busca de livros

**Arquivos:**
- Modificar: `app/(app)/biblioteca/page.tsx`
- Modificar: `lib/biblioteca/buscar.ts`
- Modificar: `lib/biblioteca/buscar.test.ts`

**Interfaces:**
- Consome: `ESTANTES` e `listarObras` (Tarefa 1).
- `ResultadoBusca.tipo` ganha `"livro"`. O `href` é `/biblioteca/textos/<obra>` e o `trecho` é o `resumo`.

- [ ] **Passo 1: teste que falha.** `buscarBiblioteca("caibalion")` traz um resultado `tipo: "livro"` com `href: "/biblioteca/textos/kybalion"`.
- [ ] **Passo 2:** rodar (FALHA), implementar a busca em título e resumo e rodar de novo (PASSA).
- [ ] **Passo 3: página.**
  - A seção "Textos-fonte" vira "Livros", com um bloco por estante que tenha livro. Estantes vazias não aparecem.
  - Cartão do livro: título, autor e ano, e o resumo em até 3 linhas.
  - Obras com `serie` aparecem agrupadas, em ordem.
  - O rótulo de busca de `tipo === "livro"` é "LIVRO".
- [ ] **Passo 4:** build verde. **Passo 5:** commit `feat(biblioteca): livros por estante e busca por livro`.

### Tarefa 6: Núcleo da voz (TTS, texto para fala, MP3)

**Arquivos:**
- Criar:
  - `lib/voz/credenciais.ts`: cópia adaptada de `zaeon-os/lib/ai/vertex-credentials.ts`, só `vertexCredentials()`
  - `lib/voz/gemini-tts.ts`
  - `lib/voz/texto.ts`: sem dependências de servidor, porque o cliente também usa
  - `lib/voz/chave.ts`
  - `lib/voz/mp3.ts`
  - `lib/voz/texto.test.ts`
  - `lib/voz/mp3.test.ts`
- Dependências: `npm i google-auth-library @breezystack/lamejs`

**Interfaces:**
- Produz:
  - `sintetizarPcm(texto: string, timeoutMs?: number): Promise<{ pcm: Int16Array; taxa: number }>`. Leda fixa, mesmo request da Zaeon (`synthGeminiTTS`), devolvendo o PCM cru em vez de WAV.
  - `textoParaFala(traducao: string): string`. Tira `[hieróglifo]`, marcas de nota (`[1]`, `*`) e markdown, e normaliza espaços. Devolve `""` se não sobrar nada.
  - `dividirParaTts(texto: string, max = 3800): string[]`. Corta em fim de frase; uma frase sozinha maior que `max` é cortada no último espaço antes de `max`.
  - `pcmParaMp3(pedacos: Int16Array[], taxa: number, kbps = 40): Uint8Array`. Junta os pedaços em um MP3 contínuo, mono.
  - `chaveVoz(obra: string, ancora: string, texto: string): string` em `lib/voz/chave.ts`, separado de `texto.ts` porque usa `node:crypto` e o `texto.ts` também roda no navegador. Devolve `${obra}/${ancora}-${sha256(texto + "|leda").slice(0, 12)}.mp3`.

- [ ] **Passo 1: testes que falham.**
  - `textoParaFala("[hieróglifo]")` dá `""`.
  - `textoParaFala("Ísis [hieróglifo] falou.[1]")` dá `"Ísis falou."`.
  - `dividirParaTts` de 10.000 caracteres em frases de 100: todos os pedaços com ≤ 3800, a junção igual ao original (espaços normalizados), e todo pedaço, menos o último, terminando em `.`, `!` ou `?`.
  - `chaveVoz` estável para o mesmo texto e diferente quando o texto muda.
  - `pcmParaMp3([new Int16Array(24000)], 24000)`: o tamanho é maior que 0 e os 11 primeiros bits são de sincronia de frame (`b[0] === 0xff && (b[1] & 0xe0) === 0xe0`).
- [ ] **Passo 2:** rodar. Esperado: FALHA. **Passo 3:** implementar. **Passo 4:** rodar. Esperado: PASSA.
- [ ] **Passo 5:** commit `feat(voz): TTS Leda, texto para fala e MP3`.

### Tarefa 7: Banco e bucket da voz

**Arquivos:**
- Criar: `supabase/migrations/20261118100000_voz.sql`
- Criar: `lib/voz/cota.ts`
- Criar: `lib/voz/cota.test.ts`

**Interfaces:**
- Migração:
  - bucket `voz`: privado, `file_size_limit` de 5 MB, `allowed_mime_types` `{audio/mpeg}`, sem políticas para `anon`/`authenticated` (só o service role).
  - tabela `voz_cache`: `chave text primary key, obra text not null, ancora text not null, bytes int not null, criado_em timestamptz default now(), ultimo_uso timestamptz default now()`.
  - tabela `voz_trafego`: `mes text primary key, bytes bigint not null default 0`.
  - tabela `voz_pedidos`: `id bigint generated always as identity primary key, user_id uuid not null references auth.users on delete cascade, criado_em timestamptz default now()`, com índice `(user_id, criado_em)`.
  - Nas três tabelas, RLS ligado e sem políticas.
  - Função `voz_somar_trafego(m text, b bigint) returns bigint`: security definer, só para o service role. Faz upsert e devolve o total.
- `cota.ts`, só lógica pura:
  - `limitesVoz(env = process.env): { tetoBytes; alvoBytes; trafegoBytes; porMinuto; porDia }`. Converte MB para bytes.
  - `escolherDespejo(itens: { chave: string; bytes: number; ultimo_uso: string }[], tetoBytes: number, alvoBytes: number): string[]`. Se o total passa do teto, devolve as chaves de `ultimo_uso` mais antigo até o total ficar ≤ alvo; senão, `[]`.
  - `mesAtual(d = new Date()): string`. Devolve `"AAAA-MM"` em UTC.

- [ ] **Passo 1: testes que falham.**
  - `limitesVoz({})` dá os padrões das regras gerais, em bytes.
  - `escolherDespejo` com o total abaixo do teto dá `[]`.
  - Com 800 MB em 8 itens de 100 MB e teto/alvo 700/600, saem os 2 mais antigos.
  - `mesAtual(new Date("2026-11-30T23:59:00Z"))` dá `"2026-11"`.
- [ ] **Passo 2:** rodar (FALHA), implementar e rodar de novo (PASSA).
- [ ] **Passo 3: aplicar a migração na nuvem.**
  - `source .env.supabase` e `npx supabase db push --linked --yes`.
  - Conferir pela API REST com o service role: `voz_cache` responde `[]`; com a chave anon, dá erro ou volta vazio.
- [ ] **Passo 4:** commit `feat(voz): bucket, cache e cotas no Supabase`.

### Tarefa 8: Rota da voz

**Arquivos:**
- Criar: `app/api/voz/[obra]/[ancora]/route.ts`
- Criar: `lib/voz/servir.ts`, a orquestração que pode ser testada com dependências injetadas.
- Criar: `lib/voz/servir.test.ts`

**Interfaces:**
- Consome:
  - `lerTexto` (Tarefa 1);
  - `textoParaFala`, `dividirParaTts`, `chaveVoz`, `sintetizarPcm` e `pcmParaMp3` (Tarefa 6);
  - `limitesVoz`, `escolherDespejo` e `mesAtual` (Tarefa 7);
  - `obterSessao` (de `lib/sessao.ts`).
- Produz:
  - `servirVoz(p: { obra: string; ancora: string; userId: string }, dep: DepVoz): Promise<RespostaVoz>`
  - `type RespostaVoz = { tipo: "url"; url: string } | { tipo: "vazio" } | { tipo: "erro"; status: 404 | 429 | 503; mensagem: string; usarVozSimples: boolean }`
  - `DepVoz`: injeta o storage, o db, o tts e o relógio.
- Comportamento da rota:
  - `401` sem sessão ou com o rito incompleto;
  - `204` para `vazio`;
  - `302` para a URL assinada (60 s);
  - JSON `{ erro, usarVozSimples }` nos erros;
  - `export const runtime = "nodejs"` e `maxDuration = 60`.

- [ ] **Passo 1: testes que falham**, com dependências falsas:
  1. Obra ou âncora inexistente dá 404, e o tts não é chamado.
  2. Âncora cuja fala é vazia dá `vazio`, e o tts não é chamado.
  3. Áudio já guardado dá `url`, atualiza `ultimo_uso`, não chama o tts e soma os bytes no tráfego.
  4. Áudio novo: o tts é chamado uma vez por pedaço de `dividirParaTts`, o storage recebe `upsert: true`, `voz_cache` ganha a linha e `voz_pedidos` ganha um registro.
  5. Com 20 pedidos no último minuto, dá 429 com `usarVozSimples: true`, sem chamar o tts.
  6. Com o tráfego do mês ≥ `trafegoBytes`, dá 503 com `usarVozSimples: true`, inclusive para áudio já guardado.
  7. Quando o total guardado passa do teto depois de gravar, as chaves de `escolherDespejo` são removidas do bucket e da tabela.
  8. Se o tts lança erro, dá 503 com `usarVozSimples: true`.
- [ ] **Passo 2:** rodar. Esperado: FALHA. **Passo 3:** implementar `servirVoz` e a rota, que liga as dependências reais: cliente admin do Supabase e `sintetizarPcm`. **Passo 4:** rodar. Esperado: PASSA.
- [ ] **Passo 5:** commit `feat(voz): rota da narração com cache, cotas e limpeza`.

### Tarefa 9: Barra de voz no leitor

**Arquivos:**
- Criar:
  - `components/biblioteca/BarraVoz.tsx`
  - `lib/biblioteca/fila.ts`
  - `lib/biblioteca/fila.test.ts`
- Modificar: `components/biblioteca/LeitorLivro.tsx`, para receber `ativa` e o play a partir de um parágrafo.

**Interfaces:**
- Produz:
  - `proximaAncora(ancoras: string[], atual: string): string | null`
  - `VELOCIDADES = [1, 1.25, 1.5] as const`
  - `BarraVoz({ obra, ancoras, aoMudar }: { obra: string; ancoras: string[]; aoMudar: (ancora: string | null) => void })`
- Comportamento:
  - `fetch(\`/api/voz/${obra}/${ancora}\`)`:
    - `ok` → blob → `URL.createObjectURL` → `<audio>`;
    - `204` → pula;
    - qualquer outra resposta → `speechSynthesis` em pt-BR com `textoParaFala` do parágrafo (a Tarefa 6 exporta `textoParaFala` sem `server-only`) e um aviso "voz simples".
  - O próximo áudio é pedido enquanto o atual toca, e os blob URLs são revogados depois de usados.
  - No fim do capítulo, para e mostra o link "Próximo capítulo".
  - Tocar em "ouvir daqui", ao lado de um parágrafo, começa a leitura nele.
  - O parágrafo ativo rola para o centro com `scrollIntoView({ block: "center", behavior: "smooth" })`.

- [ ] **Passo 1: teste que falha.** `proximaAncora(["I-1", "I-2"], "I-1")` dá `"I-2"`; com `"I-2"` dá `null`; com `"x"` dá `null`.
- [ ] **Passo 2:** rodar (FALHA), implementar e rodar de novo (PASSA).
- [ ] **Passo 3: barra.**
  - Fixa embaixo, acima da navegação do app.
  - Botões play/pause, ⏮ ⏭ e o seletor de velocidade (via `playbackRate`).
  - Tudo com `aria-label` em português.
- [ ] **Passo 4:** tsc, vitest e build. **Passo 5:** commit `feat(biblioteca): narração com a voz Leda no leitor`.

### Tarefa 10: Credenciais na Vercel e prova da voz em produção

**Arquivos:** nenhum.

- [ ] **Passo 1: copiar as variáveis da Zaeon.**
  - Copiar do `.env` da Zaeon para a Vercel da Escola (production): `GOOGLE_CREDENTIALS`, ou o trio `GOOGLE_PROJECT_ID`/`GOOGLE_CLIENT_EMAIL`/`GOOGLE_PRIVATE_KEY`, e mais `GOOGLE_LOCATION`. O valor vai por pipe, nunca impresso: `node -e` lê o `.env` e escreve no stdin de `npx vercel@latest env add NOME production`.
  - Se a Zaeon definir `GEMINI_TTS_MODEL`, copiar também.
- [ ] **Passo 2:** conferir com `npx vercel@latest env ls production | grep -E "GOOGLE|GEMINI"`. Esperado: as variáveis listadas como Secret.
- [ ] **Passo 3:** `npx vercel@latest deploy --prod --yes` e `vercel ls`. Esperado: Ready.
- [ ] **Passo 4: prova sem login de membro.**
  - `curl -s -o /dev/null -w "%{http_code}" https://escola-de-anubis.vercel.app/api/voz/liber-al/I-1` deve dar `401`.
  - A síntese real se prova num script local: `sintetizarPcm("Faze o que tu queres.")` com as variáveis exportadas na shell, sem imprimir. O PCM tem mais de 0 amostras.
  - O dono confirma o áudio no app, logado.
- [ ] **Passo 5:** anotar na memória `escola-de-anubis.md` as variáveis da voz e os tetos.

### Tarefa 11: Esteira de tradução (limpeza, segmentação, workflow)

**Arquivos:**
- Criar:
  - `scripts/traduzir/limpar.ts`
  - `scripts/traduzir/limpar.test.ts`
  - `scripts/traduzir/segmentar.ts`: CLI que gera `content/biblioteca/textos/<obra>/NN.md` só com `original`, a partir de um arquivo limpo com marcadores de capítulo `### `
  - `scripts/traduzir/README.md`: como rodar uma onda
- Os originais baixados ficam em `$SCRATCH/originais/<obra>/`, fora do repositório e tratados como dados não confiáveis.

**Interfaces:**
- Produz:
  - `tirarGutenberg(txt: string): string`: corta do fim do cabeçalho `*** START OF` até `*** END OF`.
  - `juntarHifenizacao(txt: string): string`: `"transmuta-\ntion"` vira `"transmutation"`.
  - `paragrafos(txt: string): string[]`: separa por linha em branco, junta as quebras simples e descarta números de página soltos.
  - `segmentar(txt: string, prefixo: (cap: number) => string): { titulo: string; secoes: { ancora: string; original: string }[] }[]`.

- [ ] **Passo 1: testes que falham.**
  - Um cabeçalho e rodapé de Gutenberg de exemplo são removidos.
  - `"a-\nb"` vira `"ab"`.
  - A linha `"  42  "` some.
  - Dois capítulos `### I` e `### II` geram as âncoras `I-1`… e `II-1`…
- [ ] **Passo 2:** rodar (FALHA), implementar e rodar de novo (PASSA).
- [ ] **Passo 3: script do workflow da onda.**
  - Fase A: um agente por capítulo. Recebe `docs/biblioteca/glossario.md`, o resumo da obra, o arquivo do capítulo e o último parágrafo traduzido do capítulo anterior. Preenche só `traducao`, sem mudar `ancora` nem `original`.
  - Fase B: um agente revisor por capítulo. Compara com o original, corrige no arquivo e devolve a lista do que mudou.
  - No fim, `conferirObra` em cada obra. Uma obra com problemas volta para a fase B só nas âncoras apontadas, até 2 vezes.
- [ ] **Passo 4:** commit `feat(traduzir): limpeza, segmentação e esteira da onda`.

### Tarefa 12: Onda 1 — traduzir e publicar os curtos

**Obras e slugs:**

| Slug | Obra | Estante |
|---|---|---|
| `tabua-isiaca` | Westcott, 1887 | `egito` |
| `textos-taoistas` | Balfour, 1884 | `oriente` |
| `comunidade-secreta` | Kirk/Lang, 1893 | `sonhos` |
| `numeros-westcott` | ed. 1911 | `cabala` |
| `ecos-da-gnose-01` a `-03` | os 3 primeiros livretos da série na ordem de publicação, conferida no scan | `hermetismo`, `serie: "Ecos da Gnose"` |

**Arquivos:**
- Criar: `content/biblioteca/textos/<slug>/obra.md` e os capítulos de cada obra.
- Criar: `public/biblioteca/tabua-isiaca.jpg` (prancha de 1887, domínio público), referenciada na ficha da obra pelo campo `imagem` em `obra.md`. É a única obra com imagem nesta leva: adicionar `imagem?: string` ao `Texto`, com um teste em `carregar.test.ts`.

- [ ] **Passo 1:** para cada obra, conferência de esforço de que não há edição em português. Uma obra que tiver sai da onda e é anotada em `acervo-candidatos.md`.
- [ ] **Passo 2: preparar os originais.** Baixar do Gutenberg, do snapshot do web.archive.org ou do `_djvu.txt` do archive.org; limpar e segmentar (Tarefa 11); preencher o `obra.md`: `estante`, `resumo`, `edicao`, `fonte`, `nota` padrão e `paginas_aprox`.
- [ ] **Passo 3:** rodar o workflow da onda (Tarefa 11).
- [ ] **Passo 4:** `npx vitest run lib/biblioteca/conteudo.test.ts`. Esperado: PASSA, com o conferente sem problemas em todas as obras.
- [ ] **Passo 5:** ler uma amostra de 3 seções por obra, comparando com o original, e corrigir o que destoar.
- [ ] **Passo 6:** build, deploy de produção e push. Na produção, a Biblioteca mostra as estantes com os livros novos.
- [ ] **Passo 7:** commit `feat(biblioteca): onda 1 — sete livros traduzidos`.

As ondas 2 e 3 repetem a Tarefa 12 com as obras do desenho. Cada uma é um ciclo próprio, depois que o dono aprovar a onda 1.
