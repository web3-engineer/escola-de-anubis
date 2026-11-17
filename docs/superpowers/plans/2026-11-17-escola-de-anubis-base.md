# Escola de Anúbis — Base (v0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Entregar a base navegável da Escola de Anúbis: site + PWA com Rito/Selo/Templo/Oráculo/Biblioteca/Fórum/Alquimia/Perfil/Admin, na identidade visual da imagem.

**Architecture:** Next.js App Router (TS) com Supabase (Postgres+Auth+Storage+Realtime, RLS em tudo) e Claude via `@anthropic-ai/sdk` numa rota de servidor. O cálculo astral é TS puro em `lib/astro`, testado contra a Swiss Ephemeris (usada só para gerar fixtures, nunca empacotada). Biblioteca/Alquimia/leituras são Markdown versionado em `content/`.

**Tech Stack:** Next.js (latest), React, Tailwind v4, motion, @supabase/ssr + supabase-js, Supabase CLI local (Docker), @anthropic-ai/sdk, astronomy-engine, luxon, gray-matter + react-markdown, @serwist/next, zod, vitest, Playwright (verificação manual).

**Spec:** `docs/superpowers/specs/2026-11-17-escola-de-anubis-design.md`

## Global Constraints

- Idioma da interface: português (pt-BR).
- Paleta: noite #0B0707 · carvao #160D0C · sangue #7E1A17 · brasa #C0392B · ouro #C9A45C · bronze #8A6A3B · pergaminho #E8DCC4 · cinza-cinza #8C7F75.
- Fontes: Cinzel (títulos), Cormorant Garamond (leitura), Inter (interface).
- Modelo `claude-opus-5-5`, streaming, adaptive thinking, `output_config.effort: "medium"`, `web_search_20260209` (`max_uses: 5`), `fallbacks: "default"` com beta `server-side-fallback-2026-07-01`.
- Limite do Oráculo: `ORACULO_LIMITE_DIARIO` (padrão 20); admin sem limite.
- Sem Swiss Ephemeris no código do app (AGPL). Casas Placidus; Casas Iguais quando |lat| > 66°. Nodo médio.
- Tolerâncias dos testes astrais: planetas 0,5°; Asc/MC/cúspides 1°.
- Toda tabela com RLS; `birth_data` e `oracle_*` legíveis só pelo dono.
- Fotos: EXIF removido (re-encode em canvas), até 4 por post.
- Sala B só mostra fichas com `revisado: true`.
- `prefers-reduced-motion` desliga fumaça e respiração da lua.
- Modo 3AM: 0h–5h no relógio do aparelho.

## Review Focus

1. Nascimento sem hora → Selo sem Asc/casas, sem Raio da Alma, sem quebrar Templo/Oráculo (teste em Task 2 e Task 5).
2. Datas antigas com horário de verão brasileiro (ex.: 1985-01-15 14:30 em Fortaleza vs São Paulo) → offset histórico correto (teste em Task 2).
3. Latitude alta (> 66°) → Casas Iguais, sem NaN (teste em Task 2).
4. Oráculo cita URL que não veio da busca → link removido (teste em Task 7).
5. Membro não aprovado acessando `/alquimia/*` ou lendo posts `alquimia_*` via API → bloqueado por RLS, não só pela UI (teste SQL em Task 3).

---

### Task 1: Esqueleto, identidade visual e casca

**Files:**
- Create: projeto Next.js na raiz; `app/globals.css` (tokens Tailwind v4 `@theme`), `app/layout.tsx` (fontes via `next/font/google`), `components/ornamentos/{Circulo,Crescentes,Estrela8,Ankh,FaixaHieroglifos,Lua}.tsx`, `components/fundo/Fumaca.tsx`, `components/nav/{BarraInferior,BarraLateral}.tsx`, `lib/tempo/modo3am.ts`, `app/page.tsx` (Portal), `public/arte/anubis.webp`
- Test: `lib/tempo/modo3am.test.ts`

**Interfaces:**
- Produces: `ehModo3am(data: Date): boolean` (true para horas 0–4); classes de tema `data-modo="3am"` no `<html>` via componente cliente `Modo3am`.

- [ ] Step 1: `npx create-next-app@latest . --ts --tailwind --app --eslint --src-dir=false --import-alias "@/*" --use-npm`; instalar dependências do Tech Stack; `vitest` configurado (`npm test`).
- [ ] Step 2: Teste: `ehModo3am(new Date(2026,0,1,3,0))===true`, `(…,5,0)===false`, `(…,23,59)===false`, `(…,0,0)===true`. Rodar → FAIL.
- [ ] Step 3: Implementar; rodar → PASS.
- [ ] Step 4: Tokens, fontes, ornamentos SVG, fumaça (canvas leve, pausa com reduced-motion), Portal com a arte, frase de entrada e botão "Iniciar o rito" → `/rito`.
- [ ] Step 5: `npm run build` sem erros; screenshot do Portal no navegador. Commit.

### Task 2: Motor astral (`lib/astro`)

**Files:**
- Create: `lib/astro/tipos.ts`, `lib/astro/tempo.ts`, `lib/astro/corpos.ts`, `lib/astro/casas.ts`, `lib/astro/nodo.ts`, `lib/astro/raios.ts`, `lib/astro/mapa.ts`, `scripts/fixtures-astro.py` (gera fixtures com pyswisseph, fora do bundle)
- Test: `lib/astro/mapa.test.ts`, `lib/astro/__fixtures__/mapas.json`

**Interfaces:**
- Produces:
  - `type Signo = 'aries'|…|'peixes'`; `type Corpo = 'sol'|'lua'|'mercurio'|'venus'|'marte'|'jupiter'|'saturno'|'urano'|'netuno'|'plutao'`
  - `signoDe(lon: number): { signo: Signo; grau: number }`
  - `paraUTC(data: string /*YYYY-MM-DD*/, hora: string|null /*HH:mm*/, fusoIana: string): Date` (hora nula → 12:00 local)
  - `calcularMapa(e: EntradaMapa): Mapa` com `EntradaMapa = { data: string; hora: string|null; lat: number; lon: number; fusoIana: string }` e
    `Mapa = { versao: 1; horaConhecida: boolean; corpos: Record<Corpo,{lon:number; signo:Signo; grau:number; casa:number|null; retrogrado:boolean}>; asc: number|null; mc: number|null; cuspides: number[]|null; sistemaCasas: 'placidus'|'iguais'|null; nodoNorte: {lon:number; signo:Signo; grau:number; casa:number|null}; raios: { alma: number|null; personalidade: number; dominante: number } }`
  - `raioDoSigno(s: Signo): number` (regente esotérico: aries→Mercúrio 4, touro→Vulcano 1, gemeos→Vênus 5, cancer→Netuno 6, leao→Sol 2, virgem→Lua 4, libra→Urano 7, escorpiao→Marte 6, sagitario→Terra 3, capricornio→Saturno 3, aquario→Júpiter 2, peixes→Plutão 1)

- [ ] Step 1: Script gera 6 mapas (inclui: SP 1990-07-14 08:15; Fortaleza 1985-01-15 14:30; Rio 1975-11-02 23:50; Tromsø 69.65N 2000-03-20 12:00; Sydney 1999-12-31 23:59; hora desconhecida Recife 2001-05-05) com longitudes tropicais, Asc, MC, cúspides Placidus (ou Iguais) e nodo médio.
- [ ] Step 2: Testes: cada corpo dentro de 0,5°; Asc/MC/cúspides dentro de 1°; Tromsø → `sistemaCasas==='iguais'` e nenhum NaN; hora desconhecida → `asc===null && cuspides===null && raios.alma===null`; `paraUTC('1985-01-15','14:30','America/Sao_Paulo')` = 16:30Z (horário de verão) e `'America/Fortaleza'` = 17:30Z; `raios.dominante` segue a regra do spec (mais frequente entre Sol, Lua, Asc, regente esotérico do Asc; empate → Asc). Rodar → FAIL.
- [ ] Step 3: Implementar com `astronomy-engine` (`Ecliptic(GeoVector(body, t, true))` → longitude; retrógrado comparando t±1h), Asc/MC a partir de `SiderealTime` + obliquidade, Placidus por iteração semi-arco, nodo médio por Meeus (Ω = 125.04452 − 1934.136261·T + …).
- [ ] Step 4: Rodar → PASS. Commit.

### Task 3: Banco, RLS e clientes Supabase

**Files:**
- Create: `supabase/` (`npx supabase init`), `supabase/migrations/0001_base.sql`, `supabase/seed.sql` (1 convite `ANUBIS-INICIO`), `lib/supabase/{servidor.ts,navegador.ts,admin.ts,middleware.ts}`, `middleware.ts`, `supabase/tests/rls.sql`
- Test: `supabase/tests/rls.sql` (pgTAP via `npx supabase test db`)

**Interfaces:**
- Produces: tabelas do §8 do spec; função `public.eh_admin()`; função `public.alquimia_aprovado()`; RPC `public.usar_convite(codigo text) returns boolean`; bucket privado `fotos`; `criarClienteServidor()`, `criarClienteNavegador()`, `criarClienteAdmin()`.

- [ ] Step 1: Testes pgTAP: usuário A não lê `birth_data`/`oracle_messages` de B; membro sem aprovação não lê post `alquimia_b`; aprovado lê; não-admin não altera `alquimia_status` do próprio perfil; convite usado não reutiliza. Rodar → FAIL.
- [ ] Step 2: Escrever migração (tabelas, RLS, triggers `handle_new_user` → `profiles`, papel admin por `ADMIN_EMAILS` via tabela `config_admin`).
- [ ] Step 3: `npx supabase start && npx supabase db reset && npx supabase test db` → PASS. Commit.

### Task 4: Rito de entrada

**Files:**
- Create: `app/rito/{page.tsx,convite/page.tsx,entrar/page.tsx,nascimento/page.tsx,perguntas/page.tsx,selo/page.tsx}`, `app/auth/callback/route.ts`, `app/rito/acoes.ts` (server actions), `lib/geo/buscarCidade.ts`, `lib/desperto/{perguntas.ts,pontuar.ts}`, `content/desperto/perguntas.md`
- Test: `lib/desperto/pontuar.test.ts`, `lib/geo/buscarCidade.test.ts`

**Interfaces:**
- Consumes: `calcularMapa`, `usar_convite`.
- Produces: `buscarCidade(q: string): Promise<{nome:string; uf?:string; pais:string; lat:number; lon:number; fusoIana:string}[]>` (Open-Meteo geocoding, `language=pt`); `pontuarCapitulo(respostas: number[] /*7, cada 0..3*/, mapa: Mapa): 1|2|3|4|5|6|7`; server action `salvarNascimento(form)` grava `birth_data` + `charts`.

- [ ] Step 1: Testes de `pontuarCapitulo`: respostas todas “sinais/3h” → 1; mapa com Sol em escorpião + respostas neutras → 3; empate → menor capítulo. `buscarCidade` com fetch mockado converte o JSON do Open-Meteo. FAIL.
- [ ] Step 2: Implementar; PASS.
- [ ] Step 3: Telas do rito (convite+18+, login Google/link mágico, nascimento com “não sei a hora”, 7 perguntas, revelação animada) e middleware que manda quem não terminou o rito para a etapa certa.
- [ ] Step 4: Verificar no navegador com Supabase local (Inbucket para o link mágico). Commit.

### Task 5: Meu Selo e Templo

**Files:**
- Create: `app/(app)/layout.tsx`, `app/(app)/selo/page.tsx`, `components/selo/{Roda.tsx,Leitura.tsx}`, `content/astro/{signos,casas,nodo,raios,capitulos}/*.md`, `lib/conteudo/astro.ts`, `app/(app)/templo/page.tsx`, `lib/astro/luaDoDia.ts`, `lib/recomendar.ts`
- Test: `lib/recomendar.test.ts`, `lib/astro/luaDoDia.test.ts`

**Interfaces:**
- Consumes: `Mapa`, verbetes da Task 6 (`listarVerbetes()`), posts da Task 8 (consulta direta).
- Produces: `luaDoDia(d: Date): { fase: 'nova'|'crescente'|'cheia'|'minguante'; signo: Signo; iluminacao: number }`; `recomendarVerbete(mapa: Mapa, capitulo: number, verbetes: VerbeteResumo[]): VerbeteResumo`.

- [ ] Step 1: Testes: `luaDoDia` em 2026-11-24 (cheia) e 2026-11-09 (nova) ±1 dia; `recomendarVerbete` escolhe o verbete com mais tags em comum (`signo:escorpiao`, `casa:8`, `capitulo:3`), empate → ordem alfabética; mapa sem hora não quebra. FAIL → implementar → PASS.
- [ ] Step 2: Roda SVG (signos, cúspides só se houver, planetas com glifos, nodo), leituras dos Markdown, Templo (saudação, lua, leitura, atalho Oráculo, 5 posts). Screenshot. Commit.

### Task 6: Biblioteca e conteúdo inicial

**Files:**
- Create: `content/biblioteca/verbetes/*.md` (~12), `content/biblioteca/textos/{liber-al,kybalion,sefer-yetzirah}/*.md` (original + `traducao`), `lib/biblioteca/{carregar.ts,buscar.ts}`, `app/(app)/biblioteca/{page.tsx,[tradicao]/page.tsx,v/[slug]/page.tsx,textos/[obra]/page.tsx}`
- Test: `lib/biblioteca/buscar.test.ts`

**Interfaces:**
- Produces: `listarVerbetes(): VerbeteResumo[]` (`{slug,titulo,tradicao,resumo,tags}`), `lerVerbete(slug): Verbete` (+`corpo`, `fontes:{autor,obra,ano,pagina?,link?}[]`, `relacionados`), `lerTexto(obra): { titulo; autor; secoes: {ancora; original; traducao}[] }`, `buscarBiblioteca(q: string, limite=5): { tipo:'verbete'|'texto'; slug:string; ancora?:string; titulo:string; trecho:string; href:string }[]` (busca sem acento, por termos).

- [ ] Step 1: Testes: `buscarBiblioteca('vontade')` traz o verbete Verdadeira Vontade e o trecho de Liber AL I:40 com `href` `/biblioteca/textos/liber-al#I-40`; busca sem acento ("hermes trismegisto" acha "Hermes Trismegisto"); consulta vazia → []. FAIL → implementar → PASS.
- [ ] Step 2: Escrever conteúdo (verbetes com fontes reais; textos de domínio público com tradução da Escola marcada). Telas com leitor de duas colunas (alterna no celular). Commit.

### Task 7: Oráculo 3AM

**Files:**
- Create: `lib/oraculo/{prompt.ts,links.ts,ferramentas.ts,limite.ts,camadas.ts}`, `app/api/oraculo/route.ts`, `app/(app)/oraculo/{page.tsx,[id]/page.tsx}`, `components/oraculo/{Chat.tsx,Resposta.tsx}`
- Test: `lib/oraculo/links.test.ts`, `lib/oraculo/camadas.test.ts`, `lib/oraculo/limite.test.ts`

**Interfaces:**
- Consumes: `buscarBiblioteca`, `listarVerbetes`, `Mapa`, capítulo.
- Produces: `urlsPermitidas(blocks: Anthropic.ContentBlock[]): Set<string>` (de `web_search_tool_result` e citações); `limparLinks(md: string, permitidas: Set<string>): string` (remove links/URLs não permitidas, mantém `[[slug]]` e links `/biblioteca/...`); `separarCamadas(md: string): { antiga: string; recente: string; pessoal: string }` (cabeçalhos `## Antiga`/`## Recente`/`## Pessoal`); `podePerguntar(userId): Promise<{ok:boolean; restantes:number}>`; rota `POST /api/oraculo` com corpo `{ threadId?: string; pergunta: string }` respondendo stream NDJSON `{tipo:'texto'|'fim'|'erro', …}`.

- [ ] Step 1: Testes: `limparLinks('[x](https://fake.com) e https://nasa.gov/a', new Set(['https://nasa.gov/a']))` remove o primeiro e mantém o segundo; mantém `[[liber-al]]`; `separarCamadas` com as três seções e com uma faltando (vazia); limite: 20ª pergunta ok, 21ª bloqueada, admin nunca bloqueia. FAIL → implementar → PASS.
- [ ] Step 2: Rota com SDK: sistema cacheado (persona, regras, lista de verbetes), mapa+capítulo depois do ponto de cache, ferramenta `buscar_biblioteca` (loop manual de tool use), `web_search_20260209`, tratamento de `pause_turn` e `refusal`, protocolo de crise (CVV 188 / SAMU 192). Sem `ANTHROPIC_API_KEY` → resposta “o Oráculo ainda não foi desperto” (não 500).
- [ ] Step 3: UI de chat em 3 camadas (abas no celular), links com domínio, “Publicar como relato”. Commit.

### Task 8: Fórum dos Despertos

**Files:**
- Create: `app/(app)/forum/{page.tsx,p/[id]/page.tsx,novo/page.tsx}`, `app/(app)/membro/[id]/page.tsx`, `components/forum/{Feed.tsx,Post.tsx,Editor.tsx,Comentarios.tsx}`, `lib/forum/{acoes.ts,imagem.ts}`
- Test: `lib/forum/imagem.test.ts`

**Interfaces:**
- Consumes: tabelas `posts`, `post_images`, `comments`, `reactions`, `follows`, `blocks`, `reports`.
- Produces: `reencodarSemExif(file: File, maxLado=1600): Promise<Blob>` (canvas → JPEG 0.85); actions `criarPost`, `comentar`, `ressoar`, `seguir`, `bloquear`, `denunciar`; feed aceita `espaco` para reuso pela Alquimia.

- [ ] Step 1: Teste (jsdom + canvas mock): saída é `image/jpeg`, lado maior ≤1600. FAIL → implementar → PASS.
- [ ] Step 2: Feed Todos/Seguindo cronológico com Realtime (“N novos relatos”), editor com tipo/ocorrido/local/fotos, comentários, perfil público respeitando `visibilidade`. Verificar com dois usuários no navegador. Commit.

### Task 9: Alquimia Real

**Files:**
- Create: `app/(app)/alquimia/{page.tsx,candidatura/page.tsx,a/page.tsx,b/page.tsx,ficha/[slug]/page.tsx}`, `content/alquimia/{a,b}/*.md`, `content/alquimia/termo.md`, `lib/alquimia/{fichas.ts,caderno.ts}`
- Test: `lib/alquimia/fichas.test.ts`

**Interfaces:**
- Produces: `listarFichas(sala:'a'|'b'): Ficha[]` (sala b filtra `revisado: true`); caderno de pesquisa = post com `espaco` `alquimia_a|alquimia_b` e corpo estruturado `{contexto,intencao,setSetting,sentiu,deuErrado,integrou,referencias}`.

- [ ] Step 1: Teste: ficha B com `revisado: false` não aparece; sala A lista todas. FAIL → implementar → PASS.
- [ ] Step 2: Candidatura, portão, salas com regras no topo, fichas (≈5 A, ≈3 B com `revisado:false`), cadernos reusando Feed/Editor. Commit.

### Task 10: Perfil, privacidade e Admin

**Files:**
- Create: `app/(app)/perfil/page.tsx`, `app/api/perfil/exportar/route.ts`, `lib/perfil/acoes.ts`, `app/(app)/admin/{page.tsx,convites/page.tsx,candidaturas/page.tsx,denuncias/page.tsx}`
- Test: `lib/perfil/exportar.test.ts`

**Interfaces:**
- Produces: `montarExportacao(dados): object` (perfil, nascimento, mapa, conversas, posts, comentários); actions `atualizarVisibilidade`, `apagarConta` (service role: remove fotos do Storage + `auth.admin.deleteUser`), `gerarConvite`, `revogarConvite`, `decidirCandidatura`, `resolverDenuncia`.

- [ ] Step 1: Teste: exportação inclui as chaves esperadas e não inclui dados de outro usuário. FAIL → implementar → PASS.
- [ ] Step 2: Telas; admin protegido por `eh_admin()`. Commit.

### Task 11: PWA

**Files:**
- Create: `app/manifest.ts`, `app/sw.ts` (Serwist), `public/icones/*` (gerados de `components/ornamentos` via script `scripts/icones.mjs` com sharp), `app/offline/page.tsx`, `components/pwa/ConviteInstalar.tsx`

- [ ] Step 1: Manifest (`name` "Escola de Anúbis", `short_name` "Anúbis", `display` standalone, `background_color` #0B0707, `theme_color` #0B0707, ícones 192/512 + maskable), SW com precache da casca, cache de `/selo` e `/biblioteca/*` lidos, fallback `/offline`.
- [ ] Step 2: Build de produção + Lighthouse PWA/installability sem erros; testar offline no navegador. Commit.

### Task 12: Revisão final e entrega

- [ ] `npm test`, `npm run build`, `npx supabase test db` verdes; passeio completo no navegador (rito → selo → templo → oráculo → biblioteca → fórum → alquimia → perfil) em celular e desktop; revisor independente no branch inteiro; README com como rodar e o que falta do dono (chave Anthropic, Vercel/Supabase de produção, domínio).
