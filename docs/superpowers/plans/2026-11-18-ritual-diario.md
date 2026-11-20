# Ritual diário e notificações — plano de implementação

> **Para quem executa:** SUB-SKILL OBRIGATÓRIA: use superpowers:subagent-driven-development (recomendada) ou superpowers:executing-plans para implementar este plano tarefa por tarefa. Os passos usam checkbox (`- [ ]`).

**Objetivo:** entregar o ritual diário do Tarô de Anúbis (22 Arcanos Maiores + camada do céu) com diário, códice e Vigília, mais um sistema de notificações (push + caixa de avisos).

**Arquitetura:** a carta é sorteada no banco por uma RPC idempotente (`ritual_tirar`), chamada por uma Server Action que calcula antes o dia local e o céu do dia em TypeScript. A leitura sai de Markdown em `content/tarot`. Os avisos usam funções puras testáveis (`decidirAvisos`), uma rota de cron protegida por segredo e Web Push (`web-push`); a caixa de avisos cobre quem não recebe push.

**Stack:** Next.js 16 (App Router, `proxy.ts`), Supabase (RLS, pgTAP), `astronomy-engine`, Luxon, `motion`, zod, Vitest, `web-push` (nova).

**Design:** `docs/superpowers/specs/2026-11-18-ritual-diario-design.md` (executores leem os dois).

## Restrições globais

- **Leia antes de codar:** `AGENTS.md` manda consultar `node_modules/next/dist/docs/` antes de escrever código Next (esta versão tem quebras). Rotas protegidas usam `proxy.ts`, não `middleware`.
- Identificadores, comentários e textos em **português**, como o resto do repositório. Mensagens de commit no padrão `feat(ritual): …`.
- **Toda tabela com RLS**; o dono lê e escreve só o que é dele.
- `carta` é `smallint` de **0 a 21**; `(user_id, dia)` é **único**; nota com **no máximo 2000 caracteres**.
- Segunda tiragem em **menos de 18 horas** é recusada; `p_dia` precisa estar a **±1 dia** da data UTC do servidor; a tiragem **de menos de 24 horas não se apaga**.
- Cálculo astral só com `astronomy-engine` e código próprio (sem Swiss Ephemeris).
- **Push**: no máximo **1 por dia** (dia local); silêncio padrão **22:00–08:00**; lembrete padrão **09:00**; tudo desligado até o opt-in (`lembrete_ativo`, `ceu_ativo`, `forum_ativo` = `false`); texto genérico: **"Seu ritual de hoje está pronto."** e **"Lua cheia esta noite."**; nunca nome de carta nem dado do mapa.
- Variáveis de ambiente novas: `NEXT_PUBLIC_VAPID_PUBLIC_KEY` (o cliente precisa dela; o design a chamava `VAPID_PUBLIC_KEY`), `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `CRON_SECRET`.
- Nada de contador de sequência, culpa por dia perdido, ranking, previsão ("vai acontecer") nem incentivo a acordar de madrugada.
- Respeitar `prefers-reduced-motion` em toda animação nova.

## Foco da revisão

Entradas que o design implica e nenhuma tarefa exercita por si só; cada uma tem seu teste na tarefa dona:

1. **Duplo toque ou duas abas** no gesto: a segunda chamada devolve a **mesma carta**, sem erro (Tarefas 1 e 5).
2. **Pessoa sem mapa ou sem hora de nascimento**: o ritual funciona só com a Lua do dia e nunca aponta o Ascendente (Tarefa 3).
3. **Fuso inválido ou virada da meia-noite**: a tiragem de 23:59 e a de 00:01 caem em dias distintos, e fuso desconhecido é recusado (Tarefas 2 e 5).
4. **Inscrição de push forjada** (`endpoint` apontando para um host qualquer do servidor) e inscrição expirada (410): a primeira é rejeitada, a segunda é removida sem erro (Tarefas 10 e 12).
5. **Cron executado duas vezes ou atrasado**: não gera dois avisos nem dois pushes no mesmo dia (Tarefas 1 e 11).

---

## Mapa de arquivos

| Arquivo | Responsabilidade |
|---|---|
| `supabase/migrations/20261119000000_ritual.sql` | tabelas, RLS e RPC `ritual_tirar` |
| `supabase/tests/ritual.test.sql` | pgTAP das tabelas novas |
| `lib/ritual/dia.ts` | dia local e validação de fuso |
| `lib/astro/mapa.ts` (modificar) | exporta `longitudeEm` |
| `lib/ritual/ceu.ts` | camada do céu (aspectos e Lua) |
| `content/tarot/maiores/*.md` (22) e `content/tarot/ceu.md` | leituras das cartas e dicionário do céu |
| `lib/conteudo/tarot.ts` | leitores desses Markdown |
| `lib/ritual/leitura.ts` | monta a leitura do dia e a pergunta ao Oráculo |
| `lib/ritual/tirar.ts`, `lib/ritual/acoes.ts` | chamada da RPC e Server Actions |
| `lib/ritual/entropia.ts`, `lib/ritual/vigilia.ts` | gesto → entropia; fases do mês |
| `components/mesa/*` | `Carta`, `Baralho`, `Poeira`, `Vigilia`, `Ritual`, `CartaoRitual` |
| `app/(app)/ritual/**`, `app/(app)/oraculo/**` | páginas do ritual, hub e chat movido |
| `lib/avisos/*` | decisão, envio, ciclo, cron, validação, ações |
| `app/api/cron/notificacoes/route.ts`, `proxy.ts` | agendador e exceção de autenticação |
| `public/sw.js`, `components/avisos/*`, `app/(app)/avisos/page.tsx` | push no cliente, sino, caixa, ajustes |

---

### Task 1: Banco — tabelas, RLS e `ritual_tirar`

**Arquivos:**
- Criar: `supabase/migrations/20261119000000_ritual.sql`
- Teste: `supabase/tests/ritual.test.sql`

**Interfaces:**
- Produz (para as Tarefas 5, 11, 12): tabelas `ritual_tiragens(id, user_id, dia date, fuso_iana, baralho, carta, invertida, ceu jsonb, nota, criado_em)`, `notificacao_preferencias(user_id, fuso_iana, lembrete_ativo, lembrete_hora time, silencio_inicio time, silencio_fim time, ceu_ativo, forum_ativo)`, `push_inscricoes(id, user_id, endpoint unique, p256dh, auth, falhas, criado_em, ultimo_envio_em)`, `notificacoes(id, user_id, tipo, titulo, corpo, href, dia date, criada_em, lida_em, push_em)` e a função `public.ritual_tirar(p_entropia text, p_dia date, p_fuso text, p_ceu jsonb) returns table (…colunas de ritual_tiragens…, nova boolean)`.
- Decisão do plano: `notificacoes` ganha `dia date` (dia local do aviso) com índice único `(user_id, tipo, dia)` — é o que impede aviso duplicado quando o cron roda duas vezes.

- [ ] **Passo 1: Escrever o teste pgTAP** (`ritual.test.sql`, mesmo molde de `rls.test.sql`: usuários A e B com `rito_etapa = 'completo'`). Asserções, cada uma com nome:
  - A chama `ritual_tirar('x', hoje_utc, 'America/Fortaleza', '{}')` e recebe `carta between 0 and 21` e `nova = true`.
  - A segunda chamada com o mesmo `p_dia` devolve o **mesmo** `id` e `nova = false`. **[Foco 1]**
  - Chamada com `p_dia` = hoje UTC + 2 → exceção; com fuso `'Marte/Fobos'` → exceção.
  - Com a tiragem anterior de 10 horas atrás (insira com `criado_em` antigo) e `p_dia` diferente → exceção de intervalo.
  - B não lê `ritual_tiragens`, `notificacao_preferencias`, `push_inscricoes` nem `notificacoes` de A.
  - A não consegue `insert` direto em `ritual_tiragens` (sem policy de insert).
  - A atualiza `nota` da sua tiragem, mas `update ... set carta = 3` falha (privilégio de coluna só em `nota`); nota com 2001 caracteres falha (check).
  - A apaga tiragem com `criado_em` de 25 horas atrás e **não** apaga a de agora.
  - `insert` de duas `notificacoes` com mesmo `(user_id, tipo, dia)` → a segunda viola o índice único. **[Foco 5]**
  - Apagar o perfil de A remove suas linhas das quatro tabelas (cascade).

- [ ] **Passo 2: Rodar e ver falhar.** `npx supabase test db` → falha (tabelas inexistentes). Requer Docker e `npx supabase start` (README).

- [ ] **Passo 3: Escrever a migração.** Tabelas com os tipos e padrões das Restrições globais; RLS em todas. `ritual_tiragens`: policies de select e delete (`user_id = auth.uid() and criado_em < now() - interval '24 hours'`), `revoke update` e `grant update (nota)` ao `authenticated`, sem policy de insert. `notificacoes`: select e update só do dono, `grant update (lida_em)`, insert só por service role. `push_inscricoes`: dono insere/lê/apaga. `notificacao_preferencias`: dono lê/insere/altera. `ritual_tirar` (`security definer`, `set search_path = ''`, `execute` só para `authenticated`): `pg_advisory_xact_lock(hashtext('ritual:' || uid))` como em `voz_reservar`; valida fuso com `now() at time zone p_fuso` dentro de `begin/exception` e `p_dia` a ±1 dia de `(now() at time zone 'utc')::date`; devolve a tiragem existente de `p_dia`; senão exige 18 h desde a última; sorteia `carta` e `invertida` com `gen_random_bytes` misturado (`sha256`) a `p_entropia`; faz `upsert` em `notificacao_preferencias` só do `fuso_iana`.

- [ ] **Passo 4: Rodar e ver passar.** `npx supabase test db` → todos os testes passam (confira o `plan(N)`).

- [ ] **Passo 5: Commit.** `git add supabase && git commit -m "feat(ritual): tabelas, RLS e RPC ritual_tirar"`

---

### Task 2: Dia local e fuso

**Arquivos:**
- Criar: `lib/ritual/dia.ts`
- Teste: `lib/ritual/dia.test.ts`

**Interfaces:**
- Produz: `fusoValido(fuso: string): boolean` e `diaLocal(agora: Date, fusoIana: string): string` (`"YYYY-MM-DD"`).

- [ ] **Passo 1: Escrever o teste.**
```ts
it("diaLocal segue o fuso", () => {
  expect(diaLocal(new Date("2026-11-19T02:30:00Z"), "America/Sao_Paulo")).toBe("2026-11-18");
  expect(diaLocal(new Date("2026-11-19T02:30:00Z"), "Asia/Tokyo")).toBe("2026-11-19");
});
it("virada da meia-noite separa os dias [Foco 3]", () => {
  expect(diaLocal(new Date("2026-11-19T02:59:00Z"), "America/Sao_Paulo")).toBe("2026-11-18");
  expect(diaLocal(new Date("2026-11-19T03:01:00Z"), "America/Sao_Paulo")).toBe("2026-11-19");
});
it("horário de verão: 01:30 EDT de 1/11/2026 ainda é dia 1", () => {
  expect(diaLocal(new Date("2026-11-01T05:30:00Z"), "America/New_York")).toBe("2026-11-01");
});
it("fusoValido", () => {
  expect(fusoValido("America/Fortaleza")).toBe(true);
  for (const x of ["Marte/Fobos", "", "UTC+3 ; drop"]) expect(fusoValido(x)).toBe(false);
});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/ritual/dia.test.ts` → FAIL (módulo inexistente).
- [ ] **Passo 3: Implementar** as duas funções em `lib/ritual/dia.ts` com Luxon (`DateTime.fromJSDate(...).setZone(...)`; `isValid` define a validade do fuso).
- [ ] **Passo 4: Rodar e ver passar.** Mesmo comando → PASS.
- [ ] **Passo 5: Commit.** `git commit -m "feat(ritual): dia local e validação de fuso"`

---

### Task 3: Camada do céu

**Arquivos:**
- Modificar: `lib/astro/mapa.ts` (exportar `longitudeEm`)
- Criar: `lib/ritual/ceu.ts`
- Teste: `lib/ritual/ceu.test.ts`

**Interfaces:**
- Consome: `calcularMapa`, `luaDoDia`, `Mapa`, `Corpo`, `Signo`, `FaseLua`.
- Produz: em `mapa.ts`, `longitudeEm(corpo: Corpo, data: Date): number`; em `ceu.ts`:
```ts
export type Aspecto = "conjuncao" | "sextil" | "quadratura" | "trigono" | "oposicao";
export type Transito = { corpo: Corpo; aspecto: Aspecto; alvo: "sol" | "lua" | "asc"; orbe: number };
export type CeuDoDia = { lua: { signo: Signo; fase: FaseLua }; transito: Transito | null };
export function aspectoEntre(lonA: number, lonB: number): { aspecto: Aspecto; orbe: number } | null;
export function calcularCeu(agora: Date, mapa: Mapa | null): CeuDoDia;
```
Orbes fixos: conjunção e oposição 3°; quadratura e trígono 2,5°; sextil 2°. Corpos em trânsito considerados, nesta ordem de desempate: `sol, lua, mercurio, venus, marte, saturno`; alvos natais: `sol, lua, asc` (`asc` só se `mapa.asc !== null`). Vence o menor orbe.

- [ ] **Passo 1: Escrever o teste.**
```ts
const natal = calcularMapa({ data: "1990-01-01", hora: "10:00", lat: -4.3, lon: -38.9, fusoIana: "America/Fortaleza" });
it("aspectoEntre", () => {
  expect(aspectoEntre(10, 12)?.aspecto).toBe("conjuncao");
  expect(aspectoEntre(10, 190.5)?.aspecto).toBe("oposicao");
  expect(aspectoEntre(0, 91)?.aspecto).toBe("quadratura");
  expect(aspectoEntre(0, 40)).toBeNull();
  expect(aspectoEntre(359, 1)).toMatchObject({ aspecto: "conjuncao" });   // volta do círculo
  expect(aspectoEntre(359, 1)!.orbe).toBeCloseTo(2, 5);
});
it("no instante do nascimento, Sol sobre Sol é o mais exato", () => {
  const c = calcularCeu(new Date("1990-01-01T13:00:00Z"), natal);
  expect(c.transito).toMatchObject({ corpo: "sol", alvo: "sol", aspecto: "conjuncao" });
  expect(c.transito!.orbe).toBeLessThan(0.01);
});
it("sem mapa só há Lua [Foco 2]", () => {
  const c = calcularCeu(new Date("2026-11-18T12:00:00Z"), null);
  expect(c.transito).toBeNull();
  expect(c.lua).toEqual({ signo: luaDoDia(new Date("2026-11-18T12:00:00Z")).signo, fase: luaDoDia(new Date("2026-11-18T12:00:00Z")).fase });
});
it("sem hora de nascimento nunca aponta o Ascendente [Foco 2]", () => {
  const semHora = calcularMapa({ data: "1990-01-01", hora: null, lat: -4.3, lon: -38.9, fusoIana: "America/Fortaleza" });
  for (let d = 0; d < 60; d++) expect(calcularCeu(new Date(Date.UTC(2026, 10, 1 + d, 12)), semHora).transito?.alvo).not.toBe("asc");
});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/ritual/ceu.test.ts` → FAIL.
- [ ] **Passo 3: Implementar.** Em `mapa.ts`, exporte `longitudeEm` embrulhando a função `longitude` já existente com `A.MakeTime(data)`. Em `ceu.ts`, a diferença angular usa `((a - b + 540) % 360) - 180` e o aspecto mais próximo dentro do orbe.
- [ ] **Passo 4: Rodar e ver passar.** `npx vitest run lib/ritual lib/astro` → PASS (os testes do motor astral continuam verdes).
- [ ] **Passo 5: Commit.** `git commit -m "feat(ritual): camada do céu (Lua e trânsito sobre o Selo)"`

---

### Task 4: Conteúdo do Tarô e leitura do dia

**Arquivos:**
- Criar: `content/tarot/maiores/00-o-louco.md` … `21-o-mundo.md` (22), `content/tarot/ceu.md`, `lib/conteudo/tarot.ts`, `lib/ritual/leitura.ts`
- Teste: `lib/conteudo/tarot.test.ts`, `lib/ritual/leitura.test.ts`

**Interfaces:**
- Consome: `CeuDoDia`, `NOME_SIGNO`, `NOME_FASE`, `NOME_CORPO`.
- Produz:
```ts
// lib/conteudo/tarot.ts
export type CartaTarot = { n: number; slug: string; titulo: string; capituloAfim: number; resumo: string; luz: string; sombra: string; pratica: string; corpo: string; arte: boolean };
export type DicionarioCeu = { luas: Record<Signo, string>; fases: Record<FaseLua, string>; corpos: Record<"sol"|"lua"|"mercurio"|"venus"|"marte"|"saturno", string>; aspectos: Record<Aspecto, { verbo: string; tema: string }>; alvos: Record<"sol"|"lua"|"asc", string> };
export function listarCartas(): CartaTarot[];            // 22, ordenadas por n
export function lerCarta(n: number): CartaTarot | null;
export function lerDicionarioCeu(): DicionarioCeu;
// lib/ritual/leitura.ts
export type CartaPublica = Pick<CartaTarot, "n" | "slug" | "titulo" | "resumo" | "luz" | "sombra" | "pratica" | "arte">;
export type LeituraDoDia = { carta: CartaPublica; invertida: boolean; frases: { lua: string; transito: string | null } };
export function frasesDoCeu(ceu: CeuDoDia, dic: DicionarioCeu): { lua: string; transito: string | null };
export function montarLeitura(t: { carta: number; invertida: boolean; ceu: CeuDoDia }): LeituraDoDia;   // lê o disco
export function tituloDaCarta(titulo: string, invertida: boolean): string;                                // "A Torre" / "A Torre, invertida"
export function perguntaDoRitual(titulo: string, invertida: boolean): string;
```
- Frontmatter de cada carta: `titulo, n, capitulo_afim, resumo, luz, sombra, pratica, arte` (`arte: false` até a imagem final existir) mais corpo longo, seguindo o molde de `content/astro/capitulos/1.md`.
- Mapa carta → capítulo afim (decisão do plano): cap. 1 = 0, 1, 2; cap. 2 = 9, 15, 18; cap. 3 = 12, 13, 20; cap. 4 = 16, 17, 19; cap. 5 = 7, 8, 11; cap. 6 = 4, 10, 14; cap. 7 = 3, 5, 6, 21. Numeração Rider-Waite (8 = A Força, 11 = A Justiça).
- Modelo de frase do trânsito: `Hoje {corpo} {verbo} {alvo}. {tema}`; da Lua: `{Fase} em {Signo}. {frase do signo}`.

- [ ] **Passo 1: Escrever os testes.**
```ts
// tarot.test.ts
it("há 22 cartas, de 0 a 21, completas", () => {
  const c = listarCartas();
  expect(c.map((x) => x.n)).toEqual([...Array(22).keys()]);
  for (const x of c) for (const k of ["titulo", "resumo", "luz", "sombra", "pratica"] as const) expect(x[k].length).toBeGreaterThan(10);
});
it("capitulo_afim fica entre 1 e 7 e cada capítulo tem cartas", () => {
  const caps = new Set(listarCartas().map((x) => x.capituloAfim));
  expect([...caps].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
});
it("lerCarta fora do baralho é null", () => { expect(lerCarta(22)).toBeNull(); expect(lerCarta(-1)).toBeNull(); });
it("dicionário do céu tem todas as chaves", () => {
  const d = lerDicionarioCeu();
  expect(Object.keys(d.luas)).toHaveLength(12);
  expect(Object.keys(d.fases)).toHaveLength(4);
  expect(Object.keys(d.corpos)).toHaveLength(6);
  expect(Object.keys(d.aspectos)).toHaveLength(5);
  expect(Object.keys(d.alvos)).toHaveLength(3);
});
// leitura.test.ts (com dicionário falso pequeno)
const dic = {
  luas: { touro: "Firmeza." }, fases: { cheia: "Lua cheia" }, corpos: { marte: "Marte" },
  aspectos: { quadratura: { verbo: "tensiona", tema: "Há atrito útil." } }, alvos: { sol: "o seu Sol" },
} as unknown as DicionarioCeu;                    // dicionário mínimo, só com as chaves usadas
it("frasesDoCeu monta Lua e trânsito", () => {
  const f = frasesDoCeu({ lua: { signo: "touro", fase: "cheia" }, transito: { corpo: "marte", aspecto: "quadratura", alvo: "sol", orbe: 1 } }, dic);
  expect(f.lua).toBe("Lua cheia em Touro. Firmeza.");
  expect(f.transito).toBe("Hoje Marte tensiona o seu Sol. Há atrito útil.");
});
it("sem trânsito, a frase do trânsito é null", () => {
  expect(frasesDoCeu({ lua: { signo: "touro", fase: "cheia" }, transito: null }, dic).transito).toBeNull();
});
it("montarLeitura(16, invertida) traz A Torre", () => { expect(montarLeitura({ carta: 16, invertida: true, ceu: { lua: { signo: "touro", fase: "cheia" }, transito: null } }).carta.titulo).toBe("A Torre"); });
it("perguntaDoRitual cita a carta e não envia dado do mapa", () => {
  expect(perguntaDoRitual("A Torre", true)).toContain("A Torre");
  expect(perguntaDoRitual("A Torre", true)).toContain("invertida");
});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/conteudo/tarot.test.ts lib/ritual/leitura.test.ts` → FAIL.
- [ ] **Passo 3: Escrever o conteúdo.** As 22 cartas e `ceu.md` com texto próprio rascunhado, no tom da Escola: espelho, tema e prática, **nunca previsão**; sem incentivo a acordar de madrugada. Texto marcado como rascunho para revisão do dono (acrescente "Revisão editorial das 22 cartas e do dicionário do céu" em "O que falta do dono" no README, na Tarefa 15). Implemente os leitores com `gray-matter`, no padrão de `lib/conteudo/astro.ts` (caminho `content/tarot`).
- [ ] **Passo 4: Implementar `lib/ritual/leitura.ts`** (`montarLeitura` usa `lerCarta` e `lerDicionarioCeu`; é só de servidor).
- [ ] **Passo 5: Rodar e ver passar.** Mesmo comando → PASS.
- [ ] **Passo 6: Commit.** `git commit -m "feat(ritual): conteúdo das 22 cartas e dicionário do céu"`

---

### Task 5: Tiragem — chamada da RPC e Server Actions

**Arquivos:**
- Criar: `lib/ritual/tirar.ts`, `lib/ritual/acoes.ts`
- Teste: `lib/ritual/tirar.test.ts`

**Interfaces:**
- Consome: `diaLocal`, `fusoValido` (T2), `calcularCeu` (T3), `montarLeitura`/`LeituraDoDia` (T4), `exigirMembro`, `criarClienteServidor`.
- Produz:
```ts
// tirar.ts (puro)
export type ChamadaTirar = { p_entropia: string; p_dia: string; p_fuso: string; p_ceu: CeuDoDia };
export class RitualErro extends Error { constructor(readonly codigo: "fuso_invalido" | "entropia_vazia") }
export function montarChamada(i: { agora: Date; fuso: string; entropia: string; mapa: Mapa | null }): ChamadaTirar;
// acoes.ts ("use server")
export type Tiragem = { id: string; dia: string; carta: number; invertida: boolean; ceu: CeuDoDia; nota: string | null; criado_em: string };
export type ResultadoTirar = { ok: true; tiragem: Tiragem; leitura: LeituraDoDia; nova: boolean } | { ok: false; erro: string };
export async function tirarCartaDoDia(entropia: string, fuso: string): Promise<ResultadoTirar>;
export async function anotarTiragem(id: string, nota: string): Promise<{ ok: boolean; erro?: string }>;
export async function apagarTiragem(id: string): Promise<{ ok: boolean; erro?: string }>;
```

- [ ] **Passo 1: Escrever o teste de `montarChamada`.**
```ts
const agora = new Date("2026-11-19T02:59:00Z");
it("usa o dia local do fuso e embute o céu", () => {
  const c = montarChamada({ agora, fuso: "America/Sao_Paulo", entropia: "abc", mapa: null });
  expect(c).toMatchObject({ p_dia: "2026-11-18", p_fuso: "America/Sao_Paulo", p_entropia: "abc" });
  expect(c.p_ceu.transito).toBeNull();
});
it("23:59 e 00:01 locais dão dias distintos [Foco 3]", () => {
  const a = montarChamada({ agora: new Date("2026-11-19T02:59:00Z"), fuso: "America/Sao_Paulo", entropia: "x", mapa: null });
  const b = montarChamada({ agora: new Date("2026-11-19T03:01:00Z"), fuso: "America/Sao_Paulo", entropia: "x", mapa: null });
  expect([a.p_dia, b.p_dia]).toEqual(["2026-11-18", "2026-11-19"]);
});
it("fuso inválido é recusado [Foco 3]", () => {
  expect(() => montarChamada({ agora, fuso: "Marte/Fobos", entropia: "x", mapa: null })).toThrowError(RitualErro);
});
it("entropia vazia é recusada", () => { expect(() => montarChamada({ agora, fuso: "America/Sao_Paulo", entropia: "", mapa: null })).toThrowError(RitualErro); });
it("entropia enorme é cortada em 256 caracteres", () => { expect(montarChamada({ agora, fuso: "America/Sao_Paulo", entropia: "a".repeat(5000), mapa: null }).p_entropia).toHaveLength(256); });
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/ritual/tirar.test.ts` → FAIL.
- [ ] **Passo 3: Implementar `montarChamada`.**
- [ ] **Passo 4: Implementar as Server Actions.** `tirarCartaDoDia`: `exigirMembro()`, lê o mapa (`charts`), `montarChamada`, `rpc("ritual_tirar", chamada)`, devolve `montarLeitura` da linha. Erros da RPC (intervalo, fuso) viram mensagem em português sem vazar o texto do banco. `anotarTiragem` valida nota com zod (≤ 2000) e atualiza só `nota`; `apagarTiragem` faz `delete` (o RLS barra a de menos de 24 h; a action devolve a mensagem "A tiragem de hoje fica no diário.").
- [ ] **Passo 5: Rodar e ver passar.** `npx vitest run lib/ritual` → PASS. A idempotência da RPC já está coberta pelo pgTAP da Tarefa 1.
- [ ] **Passo 6: Commit.** `git commit -m "feat(ritual): Server Actions de tirar, anotar e apagar"`

---

### Task 6: O Oráculo recebe a tiragem de hoje

**Arquivos:**
- Modificar: `lib/oraculo/prompt.ts`, `app/api/oraculo/route.ts`
- Teste: `lib/oraculo/prompt.test.ts`

**Interfaces:**
- Consome: `lerCarta`, `lerDicionarioCeu`, `frasesDoCeu`, `tituloDaCarta` (T4).
- Produz: `contextoPessoal(nome, mapa, numCapitulo, tiragem?: { titulo: string; ceu: string } | null): string`, em que `titulo` já vem de `tituloDaCarta` (inclui "invertida").

- [ ] **Passo 1: Escrever o teste.**
```ts
it("sem tiragem, o contexto não tem a seção", () => { expect(contextoPessoal("Iara", null, 1)).not.toContain("Tiragem de hoje"); });
it("com tiragem, traz a carta e o céu", () => {
  const t = contextoPessoal("Iara", null, 1, { titulo: "A Torre, invertida", ceu: "Lua cheia em Touro." });
  expect(t).toContain("## Tiragem de hoje");
  expect(t).toContain("A Torre, invertida");
  expect(t).toContain("Lua cheia em Touro.");
});
it("a persona manda tratar a tiragem como dada", () => { expect(sistemaFixo()).toContain("Tiragem de hoje"); });
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/oraculo/prompt.test.ts` → FAIL.
- [ ] **Passo 3: Implementar.** Acrescente à `PERSONA` uma instrução curta: se existir a seção "Tiragem de hoje", a carta é um fato dado pela Escola; use-a sem afirmar outra carta e sem prever. Em `route.ts`, busque a tiragem mais recente com `criado_em` nas últimas 24 h, no mesmo `Promise.all` do mapa, e passe `{ titulo, ceu }` ao `contextoPessoal`.
- [ ] **Passo 4: Rodar e ver passar.** `npx vitest run lib/oraculo` → PASS (inclui `motor.test.ts`).
- [ ] **Passo 5: Commit.** `git commit -m "feat(oraculo): tiragem de hoje no contexto pessoal"`

---

### Task 7: Kit visual da Mesa

**Arquivos:**
- Criar: `lib/ritual/entropia.ts`, `lib/ritual/vigilia.ts`, `components/mesa/Carta.tsx`, `Baralho.tsx`, `Poeira.tsx`, `Vigilia.tsx`, `CartaArte.tsx`
- Teste: `lib/ritual/entropia.test.ts`, `lib/ritual/vigilia.test.ts`

**Interfaces:**
- Produz:
```ts
// entropia.ts
export function criarColetor(): { registrar(x: number, y: number, t: number): void; resultado(): string };
// vigilia.ts
export type DiaVigilia = { dia: number; feito: boolean; fase: number /* 0..1, 0 = nova, 0.5 = cheia */ };
export function diasDoMes(mes: string /* "YYYY-MM" */, diasFeitos: string[] /* "YYYY-MM-DD" */): DiaVigilia[];
// componentes (client)
<Carta carta: CartaPublica, invertida: boolean, revelada: boolean, onRevelada?: () => void />   // giro 3D; brilho segue o ponteiro/giroscópio
<Baralho onCortar: (entropia: string) => void, desabilitado?: boolean />                          // arrastar para cortar, mais o botão "Cortar"
<Poeira intensidade?: number />                                                                  // canvas de partículas, no molde de Fumaca
<Vigilia dias: DiaVigilia[] />                                                                   // anel de fases, sem contador de sequência
<CartaArte carta: Pick<CartaPublica, "slug" | "n" | "titulo" | "arte"> />                          // imagem /arte/tarot/{slug}.webp se arte, senão placeholder SVG
```
`Carta` desenha moldura, numeral romano e nome em código (SVG + Cinzel); a imagem central vem de `CartaArte`.

- [ ] **Passo 1: Escrever os testes.**
```ts
// entropia.test.ts
it("gestos diferentes dão entropia diferente", () => {
  const a = criarColetor(); a.registrar(1, 2, 10); a.registrar(5, 9, 40);
  const b = criarColetor(); b.registrar(7, 3, 12); b.registrar(2, 2, 55);
  expect(a.resultado()).not.toBe(b.resultado());
});
it("sem nenhum toque, o resultado ainda é não vazio e varia", () => {
  const a = criarColetor().resultado(), b = criarColetor().resultado();
  expect(a.length).toBeGreaterThan(0);
  expect(a).not.toBe(b);
});
// vigilia.test.ts
it("fevereiro de 2026 tem 28 dias e marca só os dias feitos", () => {
  const d = diasDoMes("2026-02", ["2026-02-03", "2026-02-04"]);
  expect(d).toHaveLength(28);
  expect(d.filter((x) => x.feito).map((x) => x.dia)).toEqual([3, 4]);
});
it("ignora dias de outro mês", () => { expect(diasDoMes("2026-02", ["2026-03-01"]).some((x) => x.feito)).toBe(false); });
it("a fase vai de 0 a 1", () => { for (const x of diasDoMes("2026-11", [])) { expect(x.fase).toBeGreaterThanOrEqual(0); expect(x.fase).toBeLessThanOrEqual(1); } });
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/ritual/entropia.test.ts lib/ritual/vigilia.test.ts` → FAIL.
- [ ] **Passo 3: Implementar `entropia.ts`** (mistura pontos e tempos; sem ponto algum usa `crypto.getRandomValues`) **e `vigilia.ts`** (fase a partir de `MoonPhase` de `astronomy-engine` ao meio-dia UTC do dia).
- [ ] **Passo 4: Implementar os componentes.** Regras: `motion` para o giro; `prefers-reduced-motion` troca giro e partículas por fade; canvas pausa com `document.hidden` (copie o padrão de `components/fundo/Fumaca.tsx`); a revelação anuncia a carta por região `aria-live="polite"` ("A Torre, invertida"); `Baralho` tem botão "Cortar" focável por teclado; `DeviceOrientation` só com permissão pedida por gesto no iOS, recuando para o ponteiro; imagens por `next/image`. Placeholders ornamentais em SVG para as 22 cartas enquanto `arte` for `false`.
- [ ] **Passo 5: Rodar e ver passar.** Mesmo comando do passo 2 → PASS; `npx eslint components/mesa lib/ritual` → sem erros.
- [ ] **Passo 6: Commit.** `git commit -m "feat(ritual): kit visual da Mesa (carta, baralho, poeira, vigília)"`

---

### Task 8: Páginas do ritual, hub do Oráculo e card do Templo

**Arquivos:**
- Criar: `app/(app)/ritual/page.tsx`, `app/(app)/ritual/diario/page.tsx`, `app/(app)/ritual/codice/page.tsx`, `app/(app)/ritual/codice/[n]/page.tsx`, `app/(app)/oraculo/perguntar/page.tsx`, `components/mesa/Ritual.tsx`, `components/mesa/CartaoRitual.tsx`, `components/mesa/NotaDiario.tsx`
- Modificar: `app/(app)/oraculo/page.tsx` (vira hub), `components/oraculo/Chat.tsx` (prop `perguntaInicial?: string`), `app/(app)/templo/page.tsx`, `components/nav/Navegacao.tsx`
- Teste: verificação manual (os componentes são client e o Vitest do projeto só roda `lib/**` e `components/**/*.test.ts` em ambiente node)

**Interfaces:**
- Consome: Server Actions (T5), `montarLeitura`, kit da Mesa (T7), `diaLocal`, `diasDoMes`.
- Produz: rotas `/ritual`, `/ritual/diario`, `/ritual/codice`, `/ritual/codice/[n]`, `/oraculo` (hub), `/oraculo/perguntar` (o conteúdo antigo de `/oraculo`; aceita `?de=ritual`). `/oraculo/[id]` **não muda**.

- [ ] **Passo 1: Mover o chat.** Copie o conteúdo atual de `app/(app)/oraculo/page.tsx` para `oraculo/perguntar/page.tsx`. Com `?de=ritual`, a página busca a tiragem mais recente (últimas 24 h) e passa `perguntaInicial = perguntaDoRitual(...)` ao `Chat`, que só **preenche** o campo (`useState(perguntaInicial ?? "")`) e **nunca envia**. Nenhum dado da tiragem vai na URL.
- [ ] **Passo 2: Hub em `/oraculo`.** Dois `Painel` com `BotaoLink`: "Ritual de hoje" → `/ritual` e "Perguntar" → `/oraculo/perguntar`.
- [ ] **Passo 3: `/ritual`.** A página (servidor) carrega a **última tiragem** do membro e as tiragens do mês; o componente cliente `Ritual` decide, no navegador, se a última é de hoje comparando `ultima.dia` com `diaLocal(new Date(), Intl.DateTimeFormat().resolvedOptions().timeZone)` (o servidor não conhece o fuso). Estados: antessala (Lua do dia, `Baralho`), revelação (`Carta`), leitura, "já tirou hoje" (carta + leitura, sem gesto), "sem mapa" (só a Lua). O primeiro render é neutro, sem diferença entre servidor e cliente. Fechamento: **Anotar** (abre `NotaDiario`), **Pedir ao Oráculo** (link para `/oraculo/perguntar?de=ritual`), **Lembrar-me amanhã** (ligado na Tarefa 12). Mostra a `Vigilia` do mês.
- [ ] **Passo 4: Diário e códice.** `/ritual/diario` lista as tiragens (carta, data, céu, nota editável, botão apagar nas de mais de 24 h). `/ritual/codice` mostra as 22 cartas: tiradas coloridas, as demais em silhueta **sem revelar nome nem texto**; `/ritual/codice/[n]` mostra a leitura completa e as datas, e devolve `notFound()` para carta nunca tirada.
- [ ] **Passo 5: Templo e navegação.** `CartaoRitual` entra como primeiro elemento do Templo (acima do card da Lua): carta do dia se já saiu, convite se não. Em `Navegacao.tsx`, o item Oráculo fica ativo também em `/ritual` (campo opcional `tambem?: string[]` nos itens); continua com 5 itens.
- [ ] **Passo 6: Verificar.** Com Supabase local e um membro de teste (README): tirar a carta (revelação e leitura aparecem), recarregar (mesma carta, sem gesto), anotar, ver diário e códice, "Pedir ao Oráculo" (campo preenchido, nada enviado), `prefers-reduced-motion` (sem giro), teclado (Tab chega em "Cortar"), celular (largura 375). `npx eslint "app/(app)" components` → sem erros; `npm test` → verde.
- [ ] **Passo 7: Commit.** `git commit -m "feat(ritual): páginas do ritual, diário, códice e hub do Oráculo"`

---

### Task 9: Decisão de avisos (lógica pura)

**Arquivos:**
- Criar: `lib/avisos/decidir.ts`
- Teste: `lib/avisos/decidir.test.ts`

**Interfaces:**
- Consome: `diaLocal` (T2).
- Produz:
```ts
export const JANELA_MIN = 15;
export type Prefs = { lembreteAtivo: boolean; lembreteHora: string; silencioInicio: string; silencioFim: string; ceuAtivo: boolean; fusoIana: string };
export type EventoCeu = { tipo: "lua-nova" | "lua-cheia" | "eclipse"; texto: string };
export type EntradaDecisao = { agora: Date; prefs: Prefs; temTiragemHoje: boolean; temPush: boolean; jaAvisadoHoje: { ritual: boolean; ceu: boolean; pushHoje: boolean }; eventoCeuHoje: EventoCeu | null };
export type Aviso = { tipo: "ritual" | "ceu"; titulo: string; corpo: string; href: string; push: boolean; dia: string };
export function emSilencio(hhmm: string, inicio: string, fim: string): boolean;      // janela pode cruzar a meia-noite
export function horaPermitida(hhmm: string, inicio: string, fim: string): boolean;  // validação do lembrete
export function decidirAvisos(e: EntradaDecisao): Aviso[];
```
Regras: lembrete sai quando `lembreteAtivo`, a hora local está em `[lembreteHora, lembreteHora + 15 min)`, fora do silêncio, sem tiragem do dia e sem aviso de ritual no dia; evento de céu, quando `ceuAtivo`, na mesma janela, fora do silêncio e sem aviso de céu no dia; `push` é `true` só se `temPush` e ainda não houve push no dia, com **prioridade do céu sobre o ritual** (o outro vira só caixa). Títulos e corpos: `"Escola de Anúbis"` / `"Seu ritual de hoje está pronto."`, `href: "/ritual"`; o céu usa `evento.texto`.

- [ ] **Passo 1: Escrever o teste.** Base: `agora = 2026-11-19T12:00:00Z`, fuso `America/Sao_Paulo` (09:00 local), `lembreteHora "09:00"`, silêncio `22:00–08:00`.
```ts
it("emSilencio cruza a meia-noite", () => {
  for (const h of ["22:00", "23:30", "00:00", "07:59"]) expect(emSilencio(h, "22:00", "08:00")).toBe(true);
  for (const h of ["08:00", "12:00", "21:59"]) expect(emSilencio(h, "22:00", "08:00")).toBe(false);
  expect(emSilencio("03:00", "01:00", "05:00")).toBe(true);
});
it("horaPermitida recusa lembrete dentro do silêncio", () => { expect(horaPermitida("07:30", "22:00", "08:00")).toBe(false); expect(horaPermitida("09:00", "22:00", "08:00")).toBe(true); });
const base: EntradaDecisao = {
  agora: new Date("2026-11-19T12:00:00Z"),   // 09:00 em São Paulo
  prefs: { lembreteAtivo: true, lembreteHora: "09:00", silencioInicio: "22:00", silencioFim: "08:00", ceuAtivo: true, fusoIana: "America/Sao_Paulo" },
  temTiragemHoje: false, temPush: true,
  jaAvisadoHoje: { ritual: false, ceu: false, pushHoje: false }, eventoCeuHoje: null,
};
it("às 09:00 gera o lembrete, com push", () => {
  expect(decidirAvisos(base)).toEqual([{ tipo: "ritual", titulo: "Escola de Anúbis", corpo: "Seu ritual de hoje está pronto.", href: "/ritual", push: true, dia: "2026-11-19" }]);
});
it("09:14 ainda está na janela; 09:15 não", () => {
  expect(decidirAvisos({ ...base, agora: new Date("2026-11-19T12:14:00Z") })).toHaveLength(1);
  expect(decidirAvisos({ ...base, agora: new Date("2026-11-19T12:15:00Z") })).toHaveLength(0);
});
it("já tirou a carta → nada", () => expect(decidirAvisos({ ...base, temTiragemHoje: true })).toEqual([]));
it("lembrete configurado dentro do silêncio nunca sai", () => {
  const prefs = { ...base.prefs, lembreteHora: "07:30" };
  expect(decidirAvisos({ ...base, prefs, agora: new Date("2026-11-19T10:30:00Z") })).toEqual([]);   // 07:30 local
});
it("lembreteAtivo false → nada", () => expect(decidirAvisos({ ...base, prefs: { ...base.prefs, lembreteAtivo: false } })).toEqual([]));
it("já avisado hoje → nada [Foco 5]", () => expect(decidirAvisos({ ...base, jaAvisadoHoje: { ritual: true, ceu: false, pushHoje: true } })).toEqual([]));
it("sem inscrição de push → só caixa", () => expect(decidirAvisos({ ...base, temPush: false })[0]!.push).toBe(false));
it("push já enviado hoje → caixa sem push", () => expect(decidirAvisos({ ...base, jaAvisadoHoje: { ritual: false, ceu: false, pushHoje: true } })[0]!.push).toBe(false));
it("céu e ritual juntos: o push vai para o céu", () => {
  const r = decidirAvisos({ ...base, eventoCeuHoje: { tipo: "lua-cheia", texto: "Lua cheia esta noite." } });
  expect(r.map((a) => [a.tipo, a.push])).toEqual([["ceu", true], ["ritual", false]]);
});
it("o texto nunca traz nome de carta nem dado do mapa", () => {
  for (const a of decidirAvisos(base)) expect(a.corpo).not.toMatch(/torre|louco|sol em|lua em/i);
});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/avisos/decidir.test.ts` → FAIL.
- [ ] **Passo 3: Implementar** (hora local por `DateTime.setZone(prefs.fusoIana)`).
- [ ] **Passo 4: Rodar e ver passar.** Mesmo comando → PASS.
- [ ] **Passo 5: Commit.** `git commit -m "feat(avisos): decisão de quem recebe aviso agora"`

---

### Task 10: Envio de push

**Arquivos:**
- Criar: `lib/avisos/enviar.ts`, `scripts/gerar-vapid.mjs`
- Modificar: `package.json` (`web-push`, `@types/web-push`), `.env.example`, `docs/DEPLOY.md`
- Teste: `lib/avisos/enviar.test.ts`

**Interfaces:**
- Produz:
```ts
export type InscricaoPush = { id: string; endpoint: string; p256dh: string; auth: string; falhas: number };
export type EnviadorPush = (i: InscricaoPush, payload: string) => Promise<void>;   // lança erro com statusCode em falha
export type ResultadoEnvio = { ok: string[]; removidas: string[]; falhou: string[] };   // ids das inscrições
export async function enviarPush(inscricoes: InscricaoPush[], aviso: { titulo: string; corpo: string; href: string }, enviar: EnviadorPush): Promise<ResultadoEnvio>;
export function enviadorWebPush(): EnviadorPush;   // configura VAPID com NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT
```

- [ ] **Passo 1: Escrever o teste** com enviadores falsos.
```ts
const i = (id: string, falhas = 0) => ({ id, endpoint: `https://fcm.googleapis.com/${id}`, p256dh: "p", auth: "a", falhas });
it("sucesso entra em ok", async () => { expect((await enviarPush([i("1")], aviso, async () => {})).ok).toEqual(["1"]); });
it("404 e 410 removem a inscrição sem lançar [Foco 4]", async () => {
  for (const statusCode of [404, 410]) expect((await enviarPush([i("1")], aviso, async () => { throw Object.assign(new Error("x"), { statusCode }); })).removidas).toEqual(["1"]);
});
it("erro 500 conta falha; na terceira seguida remove", async () => {
  const err = async () => { throw Object.assign(new Error("x"), { statusCode: 500 }); };
  expect((await enviarPush([i("1", 0)], aviso, err)).falhou).toEqual(["1"]);
  expect((await enviarPush([i("2", 2)], aviso, err)).removidas).toEqual(["2"]);
});
it("o payload é JSON com título, corpo e href", async () => { /* captura o payload e confere as 3 chaves */ });
it("uma inscrição ruim não impede as outras", async () => {});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/avisos/enviar.test.ts` → FAIL.
- [ ] **Passo 3: Instalar e implementar.** `npm install web-push` e `npm install -D @types/web-push`. `scripts/gerar-vapid.mjs` imprime um par de chaves (`webpush.generateVAPIDKeys()`). Documente em `.env.example` e `docs/DEPLOY.md` as quatro variáveis novas e como gerar o par.
- [ ] **Passo 4: Rodar e ver passar.** Mesmo comando → PASS.
- [ ] **Passo 5: Commit.** `git commit -m "feat(avisos): envio de push com web-push e VAPID"`

---

### Task 11: Ciclo do agendador e rota de cron

**Arquivos:**
- Criar: `lib/avisos/ciclo.ts`, `lib/avisos/cron.ts`, `app/api/cron/notificacoes/route.ts`
- Modificar: `proxy.ts`
- Teste: `lib/avisos/ciclo.test.ts`, `lib/avisos/cron.test.ts`

**Interfaces:**
- Consome: `decidirAvisos` (T9), `enviarPush`/`EnviadorPush` (T10), `criarClienteAdmin`, `diaLocal`.
- Produz:
```ts
// cron.ts
export function autorizadoCron(authorization: string | null, segredo: string | undefined): boolean;   // falha fechada; comparação em tempo constante
// ciclo.ts
export type Candidato = { userId: string; prefs: Prefs; temTiragemHoje: boolean; jaAvisadoHoje: { ritual: boolean; ceu: boolean; pushHoje: boolean }; inscricoes: InscricaoPush[] };
export type DepsCiclo = {
  listarCandidatos(agora: Date): Promise<Candidato[]>;
  gravarAviso(userId: string, a: Aviso): Promise<boolean>;         // false se o índice único barrou (duplicado)
  marcarPush(userId: string, a: Aviso): Promise<void>;
  aplicarEnvio(r: ResultadoEnvio): Promise<void>;                   // apaga removidas, soma falhas, zera as ok
  enviar: EnviadorPush;
};
export async function executarCiclo(agora: Date, deps: DepsCiclo): Promise<{ avisos: number; pushes: number }>;
export function criarDepsSupabase(): DepsCiclo;                     // implementação real com o cliente admin
```
Rota: `GET /api/cron/notificacoes`, 401 sem o segredo, e roda `executarCiclo(new Date(), criarDepsSupabase())`.

- [ ] **Passo 1: Escrever os testes.**
```ts
// cron.test.ts
it("aceita Bearer certo", () => expect(autorizadoCron("Bearer abc", "abc")).toBe(true));
it("recusa ausente, errado e segredo não configurado", () => {
  expect(autorizadoCron(null, "abc")).toBe(false);
  expect(autorizadoCron("Bearer x", "abc")).toBe(false);
  expect(autorizadoCron("Bearer abc", undefined)).toBe(false);
  expect(autorizadoCron("Bearer ", "")).toBe(false);
});
// ciclo.test.ts (deps falsas em memória)
it("grava na caixa e envia push a quem tem inscrição", async () => {});
it("sem inscrição, grava só na caixa e não chama o enviador", async () => {});
it("rodar duas vezes na mesma janela não duplica aviso nem push [Foco 5]", async () => { /* gravarAviso devolve false na 2ª → enviar chamado 1 vez no total */ });
it("quem ainda não ligou o lembrete não recebe nada", async () => {});
it("inscrição removida pelo envio é repassada a aplicarEnvio", async () => {});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/avisos/ciclo.test.ts lib/avisos/cron.test.ts` → FAIL.
- [ ] **Passo 3: Implementar.** `executarCiclo`: para cada candidato, `decidirAvisos`; `gravarAviso` primeiro (se `false`, pula, inclusive o push); se `aviso.push` e há inscrições, `enviarPush` → `marcarPush` e `aplicarEnvio`. `criarDepsSupabase`: busca `notificacao_preferencias` com `lembrete_ativo or ceu_ativo`, mais inscrições, tiragens do dia local (`ritual_tiragens`) e avisos do dia, em consultas em lote. `eventoCeuHoje` é `null` aqui: os eventos do céu chegam na Fase 2.
- [ ] **Passo 4: Rota e proxy.** Em `proxy.ts`, trate `/api/cron/` como pública na checagem de login (hoje devolve 401 a `/api/*` sem sessão); o segredo é o único controle.
- [ ] **Passo 5: Rodar e ver passar.** Mesmo comando → PASS. Teste manual: `curl -i localhost:3100/api/cron/notificacoes` → 401; com `-H "Authorization: Bearer $CRON_SECRET"` → 200 e `{"avisos":0,"pushes":0}`.
- [ ] **Passo 6: Commit.** `git commit -m "feat(avisos): ciclo do agendador e rota protegida de cron"`

---

### Task 12: Push no cliente — service worker, inscrição e ações

**Arquivos:**
- Modificar: `public/sw.js`, `components/pwa/RegistrarSW.tsx` (só se necessário)
- Criar: `lib/avisos/validar.ts`, `lib/avisos/acoes.ts`, `components/avisos/PedirAvisos.tsx`
- Modificar: `components/mesa/Ritual.tsx` (botão "Lembrar-me amanhã")
- Teste: `lib/avisos/validar.test.ts`

**Interfaces:**
- Produz:
```ts
// validar.ts
export const HOSTS_PUSH: readonly string[];   // fcm.googleapis.com, updates.push.services.mozilla.com, *.notify.windows.com, web.push.apple.com, *.push.apple.com
export function endpointPermitido(endpoint: string): boolean;
export const EsquemaInscricao: z.ZodType<{ endpoint: string; p256dh: string; auth: string }>;
export function urlBase64ParaBytes(base64: string): Uint8Array;
// acoes.ts ("use server")
export async function ligarLembrete(fuso: string, inscricao: { endpoint: string; p256dh: string; auth: string } | null): Promise<{ ok: boolean; canal: "push" | "caixa"; erro?: string }>;
export async function desligarAvisos(endpoint?: string): Promise<{ ok: boolean }>;
export async function salvarPreferencias(form: FormData): Promise<{ ok: boolean; erro?: string }>;
```
`ligarLembrete` com `inscricao = null` liga só a caixa de avisos (`canal: "caixa"`).

- [ ] **Passo 1: Escrever o teste de validação.**
```ts
it("aceita os serviços de push conhecidos", () => {
  for (const u of ["https://fcm.googleapis.com/fcm/send/abc", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/Q", "https://wns2-par02p.notify.windows.com/w/?token=x"]) expect(endpointPermitido(u)).toBe(true);
});
it("recusa host arbitrário, http e IP interno [Foco 4]", () => {
  for (const u of ["https://interno.exemplo.com/x", "http://fcm.googleapis.com/x", "https://169.254.169.254/latest", "https://fcm.googleapis.com.atacante.com/x", "javascript:alert(1)", ""]) expect(endpointPermitido(u)).toBe(false);
});
it("EsquemaInscricao exige as três chaves não vazias", () => {});
it("urlBase64ParaBytes decodifica base64url sem padding", () => {});
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/avisos/validar.test.ts` → FAIL.
- [ ] **Passo 3: Implementar `validar.ts` e as ações.** As ações usam `exigirMembro`, validam o fuso (`fusoValido`) e a inscrição (`EsquemaInscricao`), gravam em `push_inscricoes`/`notificacao_preferencias` pelo cliente do usuário (RLS) e checam a `lembrete_hora` com `horaPermitida`. `ligarLembrete` define `lembrete_ativo = true`, `fuso_iana` do aparelho e, com inscrição, grava-a. Limite de taxa (design §11): recusa a inscrição se o membro já tem **5** em `push_inscricoes` (confira na verificação manual do passo 6).
- [ ] **Passo 4: Service worker.** Em `public/sw.js`: incremente `VERSAO` para `"anubis-v3"`; acrescente `/^\/ritual(\/codice)?$/` a `GUARDAR`; adicione `push` (`showNotification` com o JSON do payload, ícone `/icones/icone-192.png`, `data: { href }`, sem cache) e `notificationclick` (foca uma janela existente ou abre `href`, restrito a caminho relativo da própria origem). `/arte/tarot/*` já é cache-first pelo prefixo `/arte/`.
- [ ] **Passo 5: `PedirAvisos`.** Cliente: se `Notification` e `PushManager` existem e o app está instalado (iOS), pede a permissão **por clique**, assina com `pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ParaBytes(NEXT_PUBLIC_VAPID_PUBLIC_KEY) })` e chama `ligarLembrete(fuso, inscricao)`; se não suporta ou nega, chama com `null` e diz na tela que só a caixa de avisos foi ligada (com as instruções de instalar no iPhone). Ligue-o ao botão "Lembrar-me amanhã" da tela de leitura.
- [ ] **Passo 6: Rodar e ver passar.** `npx vitest run lib/avisos` → PASS. Verificação manual (Chrome desktop e Android): ligar, ver a inscrição em `push_inscricoes`; disparar o ciclo com `curl` + `CRON_SECRET` e `lembrete_hora` ajustada para o minuto atual (fora do silêncio) → chega a notificação genérica; clicar abre `/ritual`; no iPhone sem instalar, só a caixa.
- [ ] **Passo 7: Commit.** `git commit -m "feat(avisos): push no cliente (service worker, inscrição e ações)"`

---

### Task 13: Sino, caixa de avisos e ajustes

**Arquivos:**
- Criar: `app/(app)/avisos/page.tsx`, `components/avisos/Sino.tsx`, `components/avisos/AjustesAvisos.tsx`, `lib/avisos/consultas.ts`
- Modificar: `app/(app)/layout.tsx`, `components/nav/Navegacao.tsx`, `app/(app)/perfil/page.tsx`
- Teste: `lib/avisos/consultas.test.ts` (só a formatação)

**Interfaces:**
- Produz: `contarNaoLidas(supabase): Promise<number>`; `<Sino naoLidas: number />`; ações `marcarLida(id: string)` e `marcarTodasLidas()` em `lib/avisos/acoes.ts`; `formatarAviso(a: { criada_em: string; titulo: string; corpo: string; href: string | null }, agora: Date): { quando: string; titulo: string; corpo: string; href: string | null }` (puro: "hoje às 09:00", "ontem", data).

- [ ] **Passo 1: Escrever o teste** de `formatarAviso`: hoje → "hoje às HH:mm"; ontem → "ontem"; mais antigo → data `dd/MM`; `href` nulo preservado.
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/avisos/consultas.test.ts` → FAIL.
- [ ] **Passo 3: Implementar** `formatarAviso`, `contarNaoLidas` (contagem de `notificacoes` com `lida_em is null`) e as duas ações.
- [ ] **Passo 4: Interface.** `layout.tsx` busca `naoLidas` e passa a `Navegacao`; `Sino` aparece no topo no celular (sem cobrir o link "Perfil" do Templo) e na lateral no desktop, com o contador. `/avisos` lista os avisos (mais recentes primeiro) e tem "Marcar todas como lidas". `AjustesAvisos` entra em `/perfil`: liga/desliga o lembrete (`PedirAvisos`), escolhe a hora (recusa a que cai no silêncio, com `horaPermitida`), liga/desliga eventos do céu, e "Desligar tudo" (`desligarAvisos`). O interruptor do Fórum **não** aparece nesta entrega.
- [ ] **Passo 5: Verificar.** Com um aviso criado pelo ciclo: o sino mostra 1; abrir `/avisos` e marcar como lido zera; escolher 07:30 mostra a recusa; "Desligar tudo" remove a inscrição; leitor de tela anuncia o contador. `npx eslint "app/(app)" components lib` e `npm test` → verdes.
- [ ] **Passo 6: Commit.** `git commit -m "feat(avisos): sino, caixa de avisos e ajustes"`

---

### Task 14: LGPD — exportação e exclusão

**Arquivos:**
- Modificar: `lib/perfil/exportar.ts`, `app/api/perfil/exportar/route.ts`, `lib/perfil/exportar.test.ts`

**Interfaces:**
- Produz: `DadosExportacao` ganha `ritual: Linha[]`, `preferencias: Linha | null`, `inscricoes: Linha[]`, `avisos: Linha[]`; a saída ganha a chave `ritual: { tiragens, preferencias, avisos, inscricoes }`. Em `inscricoes` entram só `id`, `criado_em` e o domínio do `endpoint`; **nunca** `p256dh` nem `auth`.

- [ ] **Passo 1: Escrever o teste.**
```ts
it("exporta tiragens, preferências e avisos do dono e nada de outra pessoa", () => {
  const e = montarExportacao({ ...dados, ritual: [{ id: "r1", user_id: EU }, { id: "r2", user_id: "outro" }], preferencias: { user_id: EU }, inscricoes: [{ id: "i1", user_id: EU, endpoint: "https://fcm.googleapis.com/x", p256dh: "SEGREDO", auth: "SEGREDO" }], avisos: [{ id: "a1", user_id: EU }] }, EU);
  expect(e.ritual.tiragens).toHaveLength(1);
  const tudo = JSON.stringify(e);
  expect(tudo).not.toContain("SEGREDO");
  expect(tudo).not.toContain("outro");
});
it("a ordem das chaves continua estável", () => { /* acrescenta "ritual" depois de "alquimia" */ });
```
- [ ] **Passo 2: Rodar e ver falhar.** `npx vitest run lib/perfil/exportar.test.ts` → FAIL.
- [ ] **Passo 3: Implementar** o filtro por dono e a redução da inscrição; a rota passa a consultar as quatro tabelas.
- [ ] **Passo 4: Rodar e ver passar.** Mesmo comando → PASS. A exclusão da conta já é coberta por cascata no pgTAP da Tarefa 1.
- [ ] **Passo 5: Commit.** `git commit -m "feat(perfil): exportação LGPD inclui ritual e avisos"`

---

### Task 15: Documentação e fechamento

**Arquivos:**
- Modificar: `README.md`, `docs/DEPLOY.md`

- [ ] **Passo 1: Atualizar o README.** Em "O que falta do dono", acrescente: revisão editorial das 22 cartas e do dicionário do céu; produção das 22 imagens finais (`public/arte/tarot/<slug>.webp`, depois `arte: true` na carta); geração e cadastro das chaves VAPID; escolha do agendador (§8.5 do design). Em "Conteúdo", acrescente a linha `content/tarot/`.
- [ ] **Passo 2: Documentar o agendador no `docs/DEPLOY.md`.** Duas opções para chamar `GET /api/cron/notificacoes` a cada 15 minutos com `Authorization: Bearer $CRON_SECRET`: (1) Vercel Cron em `vercel.json` (`"crons": [{ "path": "/api/cron/notificacoes", "schedule": "*/15 * * * *" }]`), que exige plano pago; (2) `pg_cron` + `pg_net` no Supabase chamando a mesma URL. Registre o teste de fumaça do push em produção.
- [ ] **Passo 3: Verificação final.** `npm test` (verde), `npx supabase test db` (verde), `npx eslint .` (sem erros novos), `npm run build` (compila). Revise o design §2: nenhum anti-objetivo apareceu (sem contador de sequência, sem push com carta, sem previsão).
- [ ] **Passo 4: Commit.** `git commit -m "docs(ritual): README, deploy e agendador"`
