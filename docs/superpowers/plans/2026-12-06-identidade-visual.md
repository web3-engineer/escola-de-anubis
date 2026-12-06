# Nova identidade visual — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Logo nova, cabeçalho/menu/barra do mockup e o novo topo do Templo (com páginas Lua e Calendário), da Biblioteca e da Loja.

**Architecture:** Arte gerada uma vez por script (`sharp`) a partir dos mockups versionados em `docs/design/mockups/`.
Lógica pura (regentes dos dias, fases da Lua, categorias da Loja) em `lib/` com testes; componentes de interface finos
por cima. Nada muda no banco.

**Tech Stack:** Next.js 16.4 App Router (ler `node_modules/next/dist/docs/` antes de usar APIs do Next), React 19,
Tailwind, motion, astronomy-engine, sharp, Vitest + jsdom.

**Spec:** `docs/superpowers/specs/2026-12-06-identidade-visual-design.md`

## Global Constraints

- **Nada de "em breve" ou item incompleto.** Todo link leva a algo que existe; linha/cartão sem conteúdo não aparece.
- Textos de interface em português do Brasil, no tom da Escola. Sem promessas de efeito mágico/terapêutico.
- "Hoje" = data em `America/Sao_Paulo`.
- Celular de 320px a 430px sem rolagem horizontal; safe-area do iPhone; desktop (`md:`) com barra lateral funcionando.
- Tema escuro e tema claro (`html[data-tema="claro"]`) legíveis.
- Ícones `aria-hidden`; links e botões com nome acessível; `prefers-reduced-motion` respeitado.
- `npx vitest run`, `npx tsc --noEmit` e `npx eslint` limpos ao fim de cada tarefa.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Tema claro: logo, ilustrações e cartões precisam continuar legíveis com o fundo pergaminho (não virar "caixa preta").
2. 320px de largura: cabeçalho (☰ | logo | 🔍), barra de 5 itens e grade 2×N da Loja sem estourar.
3. Loja com categoria de produto escrita diferente ("cristal", "Cristais ", "INCENSO") casa com o cartão certo.
4. Virada do dia/hora de Brasília (ex.: 00h30 de domingo em São Paulo = 03h30 UTC) dá o regente do dia certo.
5. Biblioteca/Fórum sem cursos publicados e com o YouTube fora do ar: as linhas Cursos/Vídeos somem, nada quebra.

---

### Task 1: Arte da marca e das páginas

**Files:**
- Create: `scripts/gerar-arte.mjs`
- Create (gerados): `public/marca/logo.webp`, `public/marca/logo-pequena.webp`, `public/arte/paginas/{templo,biblioteca,loja}.webp`, `public/arte/cartoes/{mapa,lua,calendario,livros,baralhos,amuletos,cristais,incensos,elixires}.webp`
- Modify (regerados): `public/icones/{icone-192,icone-512,maskable-512,apple-touch-icon}.png`
- Delete: `app/favicon.ico` (o `metadata.icons` do `app/layout.tsx` já aponta para `/icones/icone-192.png`)
- Already in repo: `docs/design/mockups/{logo.png,biblioteca.webp,loja.webp,afiliados.webp,templo.webp}`

**Interfaces:**
- Produces: os caminhos públicos acima (consumidos pelas Tasks 3–6).

- [ ] **Step 1:** Escrever `scripts/gerar-arte.mjs` (Node ESM, `sharp`), rodado com `node scripts/gerar-arte.mjs`:
  - Logo: de `logo.png`, alfa = luminância normalizada (preto → transparente, dourado opaco, sem halo escuro), cor
    preservada; recorte justo + 4% de margem; `logo.webp` 512px de altura e `logo-pequena.webp` 160px.
  - Ícones PWA: logo centrada sobre `#0b0806` (cor `noite`; confirmar em `globals.css`), 192, 512, maskable 512 (logo
    dentro de 60% central) e apple-touch 180.
  - Páginas e cartões: `extract` de regiões dos mockups só com pintura (sem texto, borda de cartão, status bar, rótulo).
    Coordenadas constantes no script, uma por arquivo. Saída webp qualidade 82.
- [ ] **Step 2:** Rodar e abrir cada saída com a ferramenta de leitura de imagens; ajustar coordenadas até não haver
  texto nem borda de cartão em nenhuma.
- [ ] **Step 3:** Commit `feat(marca): logo nova e arte das páginas a partir dos mockups`.

### Task 2: Lógica do céu do dia

**Files:**
- Create: `lib/templo/dia.ts`, `lib/templo/dia.test.ts`

**Interfaces:**
- Consumes: `luaDoDia`, `NOME_FASE`, `FaseLua` de `lib/astro/luaDoDia.ts`; astronomy-engine `SearchMoonQuarter`/`NextMoonQuarter`.
- Produces:
  - `type Planeta = "sol"|"lua"|"marte"|"mercurio"|"jupiter"|"venus"|"saturno"`
  - `dataEmSaoPaulo(agora: Date): { ano: number; mes: number; dia: number; semana: number }` (semana 0 = domingo)
  - `regenteDoDia(agora: Date): { planeta: Planeta; nome: string; simbolo: string; arcanjo: string; palavras: string }`
  - `PALAVRAS_FASE: Record<FaseLua, string>`; `TEXTO_FASE: Record<FaseLua, { pede: string; praticas: string[] }>`
  - `proximasFases(desde: Date, dias: number): { fase: FaseLua; quando: Date }[]`
  - `semana(agora: Date): { data: Date; regente: ReturnType<typeof regenteDoDia>; fase: FaseLua }[]` (7 dias a partir
    de hoje, cada um ao meio-dia de São Paulo, `12:00-03:00` → `15:00Z`)
  - `dataPorExtenso(agora: Date): string` → `"6 de dezembro"`

Valores fixos (Heptameron): domingo Sol ☉ Miguel; segunda Lua ☽ Gabriel; terça Marte ♂ Samael; quarta Mercúrio ☿ Rafael;
quinta Júpiter ♃ Tzadkiel; sexta Vênus ♀ Anael; sábado Saturno ♄ Cassiel. Palavras: Sol "vitalidade, propósito,
liderança"; Lua "intuição, sonhos, emoções"; Marte "coragem, ação, disciplina"; Mercúrio "mente, comunicação, estudos";
Júpiter "expansão, sabedoria, generosidade"; Vênus "amor, beleza, harmonia"; Saturno "estrutura, limites, tempo".
Fases: nova "início, intenção, recolhimento"; crescente "expansão, projetos, movimento"; cheia "culminância, revelação,
gratidão"; minguante "liberação, limpeza, encerramento". As fases são as quatro de `luaDoDia` (não oito: o app já
classifica assim e o Templo, o cartão Hoje e a página da Lua precisam concordar).

- [ ] **Step 1: testes que falham** em `lib/templo/dia.test.ts`:
```ts
expect(regenteDoDia(new Date("2026-12-06T15:00:00Z"))).toMatchObject({ planeta: "sol", arcanjo: "Miguel" }); // domingo
expect(regenteDoDia(new Date("2026-12-06T02:30:00Z")).planeta).toBe("saturno"); // ainda sábado 23h30 em SP
expect(regenteDoDia(new Date("2026-12-03T15:00:00Z"))).toMatchObject({ planeta: "jupiter", arcanjo: "Tzadkiel" });
expect(dataPorExtenso(new Date("2026-12-06T02:30:00Z"))).toBe("5 de dezembro");
const f = proximasFases(new Date("2026-12-01T00:00:00Z"), 30);
expect(f.length).toBeGreaterThanOrEqual(3);
expect(f.every((x, i) => i === 0 || x.quando > f[i - 1]!.quando)).toBe(true);
expect(f.every((x) => x.quando < new Date("2026-12-31T00:00:01Z"))).toBe(true);
const s = semana(new Date("2026-12-06T15:00:00Z"));
expect(s).toHaveLength(7);
expect(s.map((d) => d.regente.planeta)).toEqual(["sol","lua","marte","mercurio","jupiter","venus","saturno"]);
```
  e um teste de que cada `fase` de `proximasFases` bate com `luaDoDia(quando)` uma hora depois (mesma classificação nos
  quartos exatos: quarto 0 → nova, 1 → crescente, 2 → cheia, 3 → minguante).
- [ ] **Step 2:** `npx vitest run lib/templo` → FAIL.
- [ ] **Step 3:** Implementar `lib/templo/dia.ts` (Intl com `timeZone: "America/Sao_Paulo"` para data e dia da semana;
  `SearchMoonQuarter` + `NextMoonQuarter` até passar de `dias`). Escrever `TEXTO_FASE` (2–3 frases + 3 práticas por fase).
- [ ] **Step 4:** `npx vitest run lib/templo` → PASS.
- [ ] **Step 5:** Commit `feat(templo): regente do dia, fases da Lua e semana`.

### Task 3: Cabeçalho, menu ☰ e barra de navegação

**Files:**
- Create: `components/nav/Cabecalho.tsx`, `components/nav/Menu.tsx`, `components/nav/Menu.test.ts`, `components/nav/icones.tsx`, `components/marca/Logo.tsx`
- Modify: `app/(app)/layout.tsx`, `components/nav/Navegacao.tsx`, `components/tema/AlternarTema.tsx`, `app/globals.css`

**Interfaces:**
- Consumes: `useCaderno()` (`{ aberto, abrir, fechar }`) de `components/caderno/CadernoProvider`; `Sino`; arte da Task 1.
- Produces:
  - `Logo({ className, pequena?: boolean, prioridade?: boolean })` — `next/image` da logo com `alt="Escola de Anúbis"`.
  - `Cabecalho({ naoLidas: number; alquimia: boolean; inicial: string })` — só no celular (`md:hidden`).
  - `Menu({ aberto, aoFechar, naoLidas, alquimia })` — gaveta.
  - `useTema(): { tema: "claro"|"escuro"; alternar(): void }` exportado de `AlternarTema.tsx` (mesma lógica de hoje).
  - Ícones de traço fino: `IconeTemplo, IconeOraculo, IconeLivro, IconeForum, IconeSacola, IconeMenu, IconeBusca` (24×24, stroke 1.4, `currentColor`).

Comportamento:
- Cabeçalho fixo no topo (`bg-noite/92` + blur, safe-area): botão ☰ (`aria-label="Abrir menu"`, `aria-expanded`,
  ponto dourado `data-aviso` quando `naoLidas > 0`), centro `Logo` + "ESCOLA DE ANÚBIS" (Cinzel, `tracking-[0.3em]`),
  🔍 link `/biblioteca?buscar=1` (`aria-label="Buscar na Biblioteca"`).
- Menu: `<dialog>` modal à esquerda (foco preso nativo, Esc fecha, toque fora fecha, fecha ao navegar). Itens, nesta
  ordem: Meu Selo `/selo`, O Caminho `/caminho`, A Balança `/balanca`, Caderno (botão: `abrir()` e fecha o menu),
  Avisos `/avisos` com contador, Alquimia Real `/alquimia` (só se `alquimia`), Perfil e privacidade `/perfil`,
  e o botão de tema (`useTema`). `aria-current="page"` no item da rota atual.
- No celular, os botões redondos antigos do topo saem; o `AlternarTema` flutuante some no celular dentro do app
  (classe no contêiner do layout + CSS), e continua como está fora do app (rito, conta) e no desktop.
- Desktop: lápis continua no canto; sacola sai; topo da barra lateral = `Logo` + nome; demais itens como hoje.
- Barra inferior: Templo, Oráculo (ativo também em `/ritual`), Biblioteca, Fórum, Loja com os ícones novos e rótulo
  Cinzel maiúsculo pequeno; `grid-cols-5`. Selo sai da barra do celular; no desktop entra na lista abaixo de Loja.
  Remove o link "Loja" solto do desktop (agora é item principal).
- `main` ganha `pt` para o cabeçalho fixo no celular.

- [ ] **Step 1: testes que falham** em `components/nav/Menu.test.ts` (jsdom; `HTMLDialogElement.prototype.showModal`/`close` stubados; `next/navigation` mockado com `usePathname` → `"/selo"`; `CadernoProvider` real ou `useCaderno` mockado):
  - abre com o ☰ e mostra os itens na ordem acima; sem `alquimia` não mostra "Alquimia Real"; com `alquimia` mostra.
  - "Meu Selo" tem `aria-current="page"`.
  - clicar em "Caderno" chama `abrir` e fecha o menu.
  - Esc (evento `cancel` do dialog) fecha.
  - `naoLidas=3` → o ☰ tem `[data-aviso]` e o item Avisos mostra "3"; `naoLidas=0` → sem `[data-aviso]`.
- [ ] **Step 2:** rodar → FAIL. **Step 3:** implementar. **Step 4:** rodar → PASS; suíte inteira, tsc, eslint.
- [ ] **Step 5:** Commit `feat(nav): cabeçalho com a logo, menu e barra nova`.

### Task 4: Topo de página e o Templo (com Lua e Calendário)

**Files:**
- Create: `components/ui/TopoPagina.tsx`, `components/templo/CartaoTemplo.tsx`, `components/templo/Hoje.tsx`, `app/(app)/templo/lua/page.tsx`, `app/(app)/templo/calendario/page.tsx`, `components/templo/Hoje.test.ts`
- Modify: `app/(app)/templo/page.tsx`, `components/nav/Navegacao.tsx` (Templo ativo também em `/templo/*` — já é por `startsWith`)

**Interfaces:**
- Consumes: Task 1 (arte), Task 2 (`regenteDoDia`, `dataPorExtenso`, `PALAVRAS_FASE`, `TEXTO_FASE`, `proximasFases`, `semana`), `luaDoDia`, `NOME_FASE`, `NOME_SIGNO`, `Lua`.
- Produces: `TopoPagina({ titulo, subtitulo, imagem?: { src, alt }, children? })` — h1 em maiúsculas espaçadas
  (`tracking-[0.25em]`), subtítulo itálico Cormorant, filete dourado `w-16`, imagem largura total com máscara em
  degradê nas quatro bordas (`mask-image`), `priority`; `CartaoTemplo({ href, arte, titulo, children })`.

- [ ] **Step 1: teste que falha** `components/templo/Hoje.test.ts`: com `vi.setSystemTime(new Date("2026-12-03T15:00:00Z"))`,
  `Hoje` renderiza "HOJE, 3 DE DEZEMBRO", "Tzadkiel", "Júpiter" e o nome da fase de `luaDoDia` naquele instante.
- [ ] **Step 2:** FAIL. **Step 3:** implementar:
  - Templo: `TopoPagina` "TEMPLO" / "Céu, Tempo e Consciência." / `templo.webp`; a saudação atual em seguida (h2);
    cartões Meu Mapa Astral → `/selo`, Fase da Lua → `/templo/lua` ("A lua agora: <fase>" em ouro), Calendário
    Esotérico → `/templo/calendario` ("Arcanjos, influências planetárias e orientações diárias."); cartão `Hoje`
    (3 colunas: Arcanjo do dia, Influência planetária, Fase lunar, com símbolo e palavras). Depois, o conteúdo atual
    sem `FundoTemplo` e sem o `Painel` antigo da Lua (substituído pelo cartão). Mantém o resto na ordem atual.
  - `/templo/lua`: `TopoPagina` "FASE DA LUA" / "<fase> em <signo>"; `Lua` grande; % iluminada; `TEXTO_FASE` (o que a
    fase pede + práticas); próximas fases (30 dias) com data por extenso e dia da semana; link de volta ao Templo.
  - `/templo/calendario`: `TopoPagina` "CALENDÁRIO ESOTÉRICO" / "Os regentes dos dias e o ciclo da Lua."; os 7 dias de
    `semana()` (hoje destacado: borda ouro, "hoje"), cada um com data, símbolo + planeta, arcanjo, palavras e fase;
    mudanças de fase em 30 dias; parágrafo curto sobre a tradição dos regentes (Heptameron, ordem caldeia).
  - Ambas as páginas novas chamam `exigirMembro()` e definem `metadata.title`.
- [ ] **Step 4:** PASS; suíte, tsc, eslint. **Step 5:** Commit `feat(templo): topo do mockup, cartão Hoje, Lua e Calendário`.

### Task 5: Biblioteca

**Files:**
- Create: `components/biblioteca/MenuBiblioteca.tsx`, `components/biblioteca/MenuBiblioteca.test.ts`, `components/biblioteca/FocarBusca.tsx`
- Modify: `app/(app)/biblioteca/page.tsx`, `components/estudos/EstudosForum.tsx` (ids `videos` e `cursos`), `components/estudos/VideosCanal.tsx` se o id ficar lá

**Interfaces:**
- Consumes: `TopoPagina`, `modulos(sb)`, `videosCanal()`, `exigirMembro()`, `Busca`.
- Produces: `MenuBiblioteca({ cursos: boolean; videos: boolean })`.

- [ ] **Step 1: testes que falham**: `MenuBiblioteca` com `{cursos:false, videos:false}` mostra só LIVROS e TEXTOS;
  com ambos `true` mostra os quatro, com `href` `#livros`, `#textos`, `/forum#cursos`, `/forum#videos`.
- [ ] **Step 2:** FAIL. **Step 3:** implementar:
  - Página: `TopoPagina` "BIBLIOTECA" / "Estudos, livros e documentos da Tradição." / `biblioteca.webp`;
    `MenuBiblioteca` (linhas com ícone de traço, título Cinzel maiúsculo, subtítulo itálico, seta →, filete entre
    linhas); depois a busca, filtros, tradições (`id="textos"`) e livros (`id="livros"`) como hoje. Só no estado sem
    busca/filtro mostra topo grande + menu; com busca/filtro, só o título compacto e os resultados.
  - `cursos` = `modulos(s.supabase)` tem algum `tipo === "curso"`; `videos` = `videosCanal()` não vazio (consultas em
    paralelo).
  - `?buscar=1` → `FocarBusca` (cliente) foca `#busca` e rola até ele.
  - Fórum: seção de vídeos `id="videos"`, seção "Cursos e leituras" `id="cursos"` (`scroll-mt` para o cabeçalho fixo).
- [ ] **Step 4:** PASS; suíte, tsc, eslint. **Step 5:** Commit `feat(biblioteca): topo do mockup e menu de conteúdos`.

### Task 6: Loja

**Files:**
- Create: `lib/loja/categorias.ts`, `lib/loja/categorias.test.ts`, `components/loja/Categorias.tsx`
- Modify: `app/(app)/loja/page.tsx`, `components/loja/Vitrine.tsx`, `components/loja/Vitrine.test.ts`, `app/globals.css` (remover `.loja-hero`/`.loja-selo` se ficarem sem uso)

**Interfaces:**
- Consumes: `Produto` de `lib/loja/produto`, `TopoPagina`.
- Produces:
  - `chaveCategoria(nome: string): string` — minúsculas, sem acento, sem espaços nas pontas, plural→singular simples
    (`ais`→`al`, `es`→`` quando a raiz termina em consoante r/s/z, `s`→``).
  - `CATEGORIAS_CONHECIDAS: { chave: string; nome: string; subtitulo: string; arte: string }[]` para Livros
    ("Obras e edições da Escola"), Baralhos ("Tarôs e oráculos autorais"), Amuletos ("Consagração e proteção"),
    Cristais ("Pedras de poder e cura"), Incensos ("Ervas, resinas e defumações"), Elixires ("Óleos, essências e
    fórmulas"); `arte` = `/arte/cartoes/<slug>.webp`.
  - `categoriasDaVitrine(produtos: Produto[]): { nome: string; chave: string; subtitulo: string; arte: string | null; total: number }[]`
    — uma por chave, na ordem do primeiro produto, `nome` = o da conhecida ou o primeiro escrito; desconhecida →
    `arte: null`, `subtitulo: "<n> produto(s)"`.
  - `Vitrine({ produtos, produtoInicial, categoria?: string })` filtra por `chaveCategoria(p.categoria) === chaveCategoria(categoria)`.

- [ ] **Step 1: testes que falham** (`lib/loja/categorias.test.ts`):
```ts
expect(chaveCategoria(" Cristais ")).toBe(chaveCategoria("cristal"));
expect(chaveCategoria("INCENSO")).toBe(chaveCategoria("Incensos"));
expect(chaveCategoria("Elixires")).toBe(chaveCategoria("elixir"));
expect(chaveCategoria("Óleos")).toBe(chaveCategoria("oleo"));
const cs = categoriasDaVitrine([p("Cristal"), p("Velas"), p("cristais"), p("Velas")]);
expect(cs.map((c) => [c.nome, c.total, c.arte !== null])).toEqual([["Cristais", 2, true], ["Velas", 2, false]]);
```
  e em `Vitrine.test.ts`: com `categoria="cristais"` só os produtos de cristal aparecem.
- [ ] **Step 2:** FAIL. **Step 3:** implementar:
  - Página: `TopoPagina` "LOJA DA ESCOLA" / "Objetos, livros e instrumentos para a sua prática." / `loja.webp`;
    `Categorias` (grade 2 colunas, cartões `rounded-2xl` com borda bronze fina, arte em cima, nome Cinzel maiúsculo,
    subtítulo itálico, seta; desconhecida usa ornamento ✧ dourado), cada cartão é link `?categoria=<nome>`; com filtro
    ativo, o cartão fica marcado (`aria-current`) e aparece "Todas" (`/loja`) acima da vitrine; vitrine filtrada;
    aviso de parceiros como hoje. Sem produtos publicados: só o topo e a frase atual de vitrine vazia (ver Vitrine).
  - `searchParams.categoria` lido na página; categoria inexistente → vitrine sem filtro.
- [ ] **Step 4:** PASS; suíte, tsc, eslint. **Step 5:** Commit `feat(loja): topo do mockup e cartões de categoria`.

### Task 7: Verificação no navegador

- [ ] Subir o app local, entrar com a conta de teste, e conferir em 375px e 320px e no desktop, nos temas escuro e
  claro: cabeçalho, menu (abrir, Esc, Caderno, tema), barra, Templo, Lua, Calendário, Biblioteca (com e sem
  cursos/vídeos), `?buscar=1`, Loja (com produtos de categorias variadas, filtro, "Todas"), ícone do PWA.
- [ ] Corrigir o que aparecer, com commit por correção.
