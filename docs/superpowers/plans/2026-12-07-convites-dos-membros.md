# Convites dos membros — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** cada membro com rito completo gera até 12 convites por ano (calendário de São Paulo) numa tela "Meus convites", com o limite garantido no banco.

**Architecture:** funções `security definer` no Postgres criam, cancelam e listam os convites do membro e travam o perfil para o limite valer sob cliques simultâneos. Membros não ganham acesso direto à tabela `invites`. O app só chama essas funções por server actions; o rito aceita o código pela URL; o admin passa a ver quem convidou quem.

**Tech Stack:** Next.js 16.4 App Router, React 19, Tailwind 4, Supabase (Postgres + RLS), Vitest + jsdom, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-07-convites-dos-membros-design.md`

## Global Constraints

- Limite: 12 convites por ano do calendário em `America/Sao_Paulo`; não acumula.
- Gastam saldo: convites criados pelo membro no ano com `usado_por is not null`, ou ainda utilizáveis (`not revogado and (expira_em is null or expira_em > now())`).
- Validade do convite do membro: 14 dias.
- Quem convida: `rito_etapa = 'completo'` e `not suspenso`.
- Convite cujo criador está suspenso não vale (em `convite_valido`, `usar_convite` e `entregar_convite`).
- O membro nunca recebe `usado_por` nem o codinome de quem usou.
- Formato do código: `ANUBIS-` + 12 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (o mesmo de `lib/admin/acoes.ts`).
- Next 16: `searchParams` é Promise. Tailwind 4: modificador `!` no fim. Textos em português do Brasil.
- Testes: `npx vitest run` e `npx supabase test db` (Supabase local de pé; `export PATH=/usr/local/bin:$PATH`).
- A migração só vai para produção com o OK do dono (`npx supabase migration list --linked` antes do push).
- Correção ao spec: o spec fala em "regra de RLS nova" para o membro ler os próprios convites. Este plano usa a função `meus_convites()` no lugar, para não expor `usado_por` (o spec manda esconder quem usou). Nenhuma policy nova em `invites`.

## Review Focus

1. Dois pedidos simultâneos com 11 convites gastos não podem gerar dois convites: o `for update` no perfil é a defesa (pgTAP não simula concorrência; o revisor confere o lock antes da contagem).
2. Convite criado às 23h de 31/12 em São Paulo (02h UTC de 1º/1) conta para o ano que terminou. Teste na Task 1.
3. Convite de membro suspenso recusado pelos três caminhos que consomem convite. Teste na Task 1.
4. Código na URL em minúsculas, com espaços ou com lixo: vira o código limpo ou vazio. Teste na Task 4.
5. O membro não descobre quem usou o convite dele. Teste na Task 1 (`meus_convites` sem `usado_por`) e na Task 3 (a tela não mostra nome).

---

### Task 1: Banco — limite, funções do membro e convites de suspensos

**Files:**
- Create: `supabase/migrations/20261207000000_convites_membros.sql`
- Create: `supabase/tests/convites.test.sql`

**Interfaces:**
- Produces (todas `security definer`, `set search_path = ''`, `revoke ... from public, anon`, `grant execute ... to authenticated`):
  - `public.convites_restantes() returns integer`: 12 menos os convites do `auth.uid()` que gastam saldo no ano corrente; nunca menor que 0.
  - `public.convite_criar(nota text) returns text`: devolve o código criado. Erros: `raise exception 'convite_nao_autorizado' using errcode = '42501'` (anônimo, rito incompleto, suspenso); `raise exception 'convite_sem_saldo' using errcode = 'P0001'`. Nota: `left(nullif(btrim(nota), ''), 120)`. `expira_em = now() + interval '14 days'`. Trava com `perform 1 from public.profiles where id = auth.uid() for update` antes de contar. Código gerado com `extensions.gen_random_bytes(12)` mapeado no alfabeto; até 3 tentativas se colidir.
  - `public.convite_cancelar(codigo text) returns boolean`: marca `revogado = true` só se `criado_por = auth.uid()`, `usado_por is null` e `not revogado`; `found` é o retorno.
  - `public.meus_convites() returns table (codigo text, nota text, estado text, expira_em timestamptz, usado_em timestamptz, criado_em timestamptz)`: convites do `auth.uid()`, mais novos primeiro, limite 200. `estado` em `'usado' | 'cancelado' | 'expirado' | 'esperando'`, nessa precedência.
  - Interno: `public.convite_criador_ativo(criador uuid) returns boolean` (`criador is null` ou perfil não suspenso), usado nas três funções existentes, que são recriadas com `and public.convite_criador_ativo(i.criado_por)` na condição.

- [ ] **Step 1: Escrever `supabase/tests/convites.test.sql`** no estilo de `supabase/tests/balanca.test.sql` (begin, pgtap, usuários `00000000-…-00a` A completo, `…00b` B completo, `…00d` D rito incompleto, `…00e` E completo e suspenso, admin `…00f`; finish; rollback). Seeds como dono do banco para A: um convite usado neste ano, um cancelado sem uso neste ano, um expirado sem uso neste ano, um usado criado em `(date_trunc('year', now() at time zone 'America/Sao_Paulo') - interval '1 hour') at time zone 'America/Sao_Paulo'`. Um convite não usado de E e um não usado do admin. Asserções:
  - como A: `convites_restantes() = 11`;
  - `convite_criar('  Ana  ')` casa `'^ANUBIS-[A-HJ-NP-Z2-9]{12}$'`, a linha tem `nota = 'Ana'`, `criado_por = A` e `expira_em` entre `now() + 13 days 23 hours` e `now() + 14 days 1 hour`; `convite_criar('')` grava `nota` nula;
  - após mais 9 criações, `convites_restantes() = 0` e `convite_criar(null)` lança `P0001` / `convite_sem_saldo`;
  - `convite_cancelar(<um dos novos>)` = true e `convites_restantes() = 1`; cancelar de novo = false; cancelar o convite usado = false; cancelar um código de B = false;
  - `pg_get_function_result('public.meus_convites()'::regprocedure)` é exatamente `'TABLE(codigo text, nota text, estado text, expira_em timestamp with time zone, usado_em timestamp with time zone, criado_em timestamp with time zone)'` (sem `usado_por`), e a função devolve os estados `usado`, `cancelado`, `expirado`, `esperando` dos seeds;
  - a conta nova dos testes de consumo é um usuário G com `rito_etapa` padrão (`'convite'`);
  - como A, `select count(*) from public.invites` = 0 e `insert into public.invites` lança `42501`;
  - como D e como E: `convite_criar(null)` lança `42501` / `convite_nao_autorizado`; como anônimo: lança `42501`;
  - `convite_valido(<de E>)` = false; `convite_valido(<do admin>)` = true; `usar_convite(<de E>)` como uma conta nova em etapa `convite` = false; `entregar_convite(<de E>, <conta nova>)` como `service_role` = false.

- [ ] **Step 2: Rodar e ver falhar**

Run: `npx supabase test db`
Expected: FAIL em `convites.test.sql` (funções não existem).

- [ ] **Step 3: Escrever a migração** com as funções das Interfaces. Recriar `convite_valido`, `usar_convite` e `entregar_convite` com o mesmo corpo de `20261117000000_base.sql` e `20261118000000_credencial.sql` mais a condição do criador ativo, mantendo grants e revokes atuais.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx supabase db reset && npx supabase test db`
Expected: todos os arquivos PASS.

- [ ] **Step 5: Commit** — `feat(convites): limite anual e funções do membro no banco`

### Task 2: Server actions e link do convite

**Files:**
- Create: `lib/convites/link.ts`, `lib/convites/acoes.ts`
- Test: `lib/convites/link.test.ts`, `lib/convites/acoes.test.ts`

**Interfaces:**
- Consumes: RPCs da Task 1.
- Produces:
  - `linkDoConvite(origem: string, codigo: string): string` → `${origem}/rito/convite?codigo=${encodeURIComponent(codigo)}`.
  - `type EstadoConvite = { erro?: string; codigo?: string }`
  - `gerarConviteMembro(_: EstadoConvite, form: FormData): Promise<EstadoConvite>` (`"use server"`, `exigirMembro()`, `rpc("convite_criar", { nota })`, `revalidatePath("/convites")`).
  - `cancelarConviteMembro(codigo: string): Promise<void>` (ignora código fora de `/^ANUBIS-[A-Z0-9]{12}$/`).

- [ ] **Step 1: Testes que falham**
  - `linkDoConvite("https://x.app", "ANUBIS-ABC") === "https://x.app/rito/convite?codigo=ANUBIS-ABC"`.
  - `gerarConviteMembro` com rpc ok `{ data: "ANUBIS-AAAAAAAAAAAA" }` → `{ codigo: "ANUBIS-AAAAAAAAAAAA" }`, rpc chamada com `{ nota: "Ana" }`, `revalidatePath("/convites")`.
  - erro `{ message: "convite_sem_saldo" }` com relógio em 2026-12-07 → `{ erro: "Seus 12 convites de 2026 já foram usados. Eles voltam em 1º de janeiro." }` (ano de São Paulo; com relógio em `2027-01-01T02:00:00Z` diz 2026).
  - qualquer outro erro → `{ erro: "Não consegui gerar o convite agora. Tente de novo em instantes." }`.
  - `cancelarConviteMembro("x")` não chama rpc; com código válido chama `rpc("convite_cancelar", { codigo })` e `revalidatePath("/convites")`.
  - Mocks como em `lib/balanca/acoes.test.ts` (`exigirMembro`, `next/cache`).
- [ ] **Step 2:** `npx vitest run lib/convites` → FAIL (módulos não existem).
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run lib/convites` → PASS.
- [ ] **Step 5: Commit** — `feat(convites): ações do membro e link do convite`

### Task 3: Tela "Meus convites" e entrada no menu

**Files:**
- Create: `app/(app)/convites/page.tsx`, `components/convites/MeusConvites.tsx`
- Modify: `components/nav/icones.tsx` (novo `IconeConvite`, envelope em traço fino como os outros), `components/nav/Menu.tsx` (item "Meus convites" logo antes de Avisos), `components/nav/Navegacao.tsx` (link de desktop "Meus convites" depois de A Balança, no mesmo estilo)
- Test: `components/convites/MeusConvites.test.ts`, `components/nav/Menu.test.ts`

**Interfaces:**
- Consumes: `gerarConviteMembro`, `cancelarConviteMembro`, `linkDoConvite`, RPCs `convites_restantes` e `meus_convites`.
- Produces: `type ConviteDoMembro = { codigo: string; nota: string | null; estado: "usado" | "cancelado" | "expirado" | "esperando"; expira_em: string | null; usado_em: string | null }`; `MeusConvites({ restantes, ano, convites }: { restantes: number; ano: number; convites: ConviteDoMembro[] })` (client).

A página (`exigirMembro`, `export const metadata = { title: "Meus convites" }`) usa `TopoPagina` sem imagem (título "Meus convites", subtítulo "A Escola cresce por quem já está nela."), chama as duas RPCs e passa o ano de São Paulo (`dataEmSaoPaulo` de `lib/templo/dia.ts`).

- [ ] **Step 1: Testes que falham** (jsdom, createRoot, mocks de `next/navigation` e das ações):
  - `restantes: 11, ano: 2026` → texto "Restam 11 de 12 convites em 2026."; `restantes: 1` → "Resta 1 de 12 convites em 2026.";
  - `restantes: 0` → sem formulário e com "Seus convites de 2026 acabaram. Eles voltam em 1º de janeiro.";
  - estados com datas em São Paulo: esperando → "Esperando uso até 21/12", usado → "Usado em 10/12", expirado → "Expirou em 05/12", cancelado → "Cancelado"; a nota aparece quando existe;
  - só `esperando` tem "Copiar link" e "Cancelar"; "Copiar link" chama `navigator.clipboard.writeText` com `linkDoConvite(location.origin, codigo)` e troca o rótulo para "Link copiado";
  - depois de gerar (estado da ação com `codigo`), o novo link aparece em destaque com "Copiar link";
  - nenhum texto da tela contém codinome de quem usou (os dados nem chegam);
  - `Menu.test.ts`: a ordem esperada dos itens passa a ter "Meus convites" logo antes de "Avisos", com `aria-current` em `/convites`.
- [ ] **Step 2:** `npx vitest run components/convites components/nav` → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run components/convites components/nav` → PASS.
- [ ] **Step 5: Commit** — `feat(convites): tela Meus convites no menu`

### Task 4: Código do convite pela URL no rito

**Files:**
- Create: `lib/rito/codigoDaUrl.ts`
- Modify: `app/rito/convite/page.tsx` (lê `searchParams.codigo`), `components/rito/FormConvite.tsx` (prop `codigoInicial?: string`, usada como `defaultValue` quando `estado.valores?.codigo` é indefinido)
- Test: `lib/rito/codigoDaUrl.test.ts`

**Interfaces:**
- Produces: `codigoDaUrl(v: string | string[] | undefined): string` → maiúsculas, sem espaços nas pontas, só `[A-Z0-9-]`, no máximo 32 caracteres; com array usa o primeiro; se sobrar algo fora do padrão `^[A-Z0-9-]{6,32}$` devolve `""`.

- [ ] **Step 1: Testes que falham:** `" anubis-abc123def456 "` → `"ANUBIS-ABC123DEF456"`; `["ANUBIS-X1Y2Z3W4V5U6", "outro"]` → o primeiro; `"<script>"` → `""`; `undefined` → `""`; `"A".repeat(40)` → `""`.
- [ ] **Step 2:** `npx vitest run lib/rito/codigoDaUrl.test.ts` → FAIL.
- [ ] **Step 3:** implementar e ligar na página e no formulário.
- [ ] **Step 4:** `npx vitest run lib/rito` → PASS.
- [ ] **Step 5: Commit** — `feat(rito): convite chega com o código preenchido`

### Task 5: Admin vê quem convidou

**Files:**
- Create: `lib/admin/convidados.ts`
- Modify: `app/(admin)/admin/convites/page.tsx` (cada linha mostra "de <codinome>" do criador, via `criador:profiles!invites_criado_por_fkey(codinome)`), `app/(admin)/admin/membros/page.tsx` (cada membro mostra "convidado por <codinome>" quando houver)
- Test: `lib/admin/convidados.test.ts`

**Interfaces:**
- Produces: `convidadoPor(convites: { usado_por: string | null; criador: { codinome: string | null } | null }[]): Map<string, string>` → `usado_por` → codinome do criador; ignora convite sem `usado_por` ou criador sem codinome.

- [ ] **Step 1: Teste que falha:** dois convites usados (criadores "lince" e "corvo"), um não usado e um com criador nulo → mapa com exatamente as duas entradas.
- [ ] **Step 2:** `npx vitest run lib/admin/convidados.test.ts` → FAIL.
- [ ] **Step 3:** implementar; na página de membros, buscar `invites` com `usado_por in (ids)` e o criador embutido.
- [ ] **Step 4:** `npx vitest run lib/admin` → PASS; depois a suíte inteira `npx vitest run`, `npx tsc --noEmit`, `npx eslint` limpos.
- [ ] **Step 5: Commit** — `feat(admin): ver quem convidou cada pessoa`

### Task 6: Conferência no navegador

- [ ] Com o Supabase local e o servidor de dev: entrar como membro de teste, gerar convite, copiar link, abrir o link numa janela anônima e ver o código preenchido; cancelar outro e ver o saldo voltar; conferir no admin. Celular (375px e 320px) e computador, temas escuro e claro.
- [ ] Commit das correções que surgirem.
