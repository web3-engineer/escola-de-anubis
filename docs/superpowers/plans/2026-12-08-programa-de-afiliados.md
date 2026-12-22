# Programa de Afiliados — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** membros afiliados divulgam os produtos da Loja por links próprios que abrem uma página pública da Escola; o app conta os cliques, credita as vendas da Shopee uma vez por dia e o dono paga por Pix pelo admin.

**Architecture:** o dinheiro e as regras de crédito ficam no Postgres: tabelas com RLS (só o dono do cadastro e os administradores leem) e funções `security definer` para entrar, gerar link, registrar vendas e pagar. Um histórico de períodos (participação, suspensão, abertura do programa) decide se uma compra credita. Toda chamada à Shopee passa por um único módulo (`lib/afiliados/shopee.ts`) testado com respostas de exemplo; a busca diária é uma tarefa agendada no padrão de `jobs/avisos-loja.ts`. A página pública `/a/<codigo>/<ref>` lê pelo cliente de serviço e conta o clique depois de responder (`after`).

**Tech Stack:** Next.js 16.4 App Router, React 19, Tailwind 4, Supabase (Postgres + RLS), `@vercel/schedules`, esbuild, Vitest + jsdom, pgTAP.

**Spec:** `docs/superpowers/specs/2026-12-08-programa-de-afiliados-design.md`

## Global Constraints

- Valores em centavos (`bigint` no banco, `number` inteiro no TS). Parte do membro = `floor(comissão da Escola × porcentagem / 100)`.
- Padrões: porcentagem 50, mínimo 5000 centavos (R$ 50). Ajustáveis no admin: porcentagem 1–100, mínimo 0–10.000.000.
- Código do afiliado e `ref` do link: 8 caracteres de `ABCDEFGHJKLMNPQRSTUVWXYZ23456789`, regex `^[A-HJ-NP-Z2-9]{8}$`, gerados com `extensions.gen_random_bytes` como em `convite_criar`.
- Endereço público: `/a/<codigo>/<ref>`. `subIds` enviados à Shopee: `[codigo, ref]`.
- Busca diária: `0 7 * * *` (UTC) = 04:00 em Brasília; janela de 90 dias; `limit` 500.
- Estados da venda: `a_confirmar`, `liberada`, `cancelada` (no banco). Na tela: "A confirmar", "Liberada", "Cancelada", "Paga".
- Guarda dos dados fiscais: 5 anos depois do último pagamento (ou do fim da participação, se nunca recebeu).
- Novo tipo de aviso: `afiliados`.
- Variáveis: o app só lê `SHOPEE_APP_ID` e `SHOPEE_SECRET`. `SHOPEE_API_URL` só é lida fora de produção (`NODE_ENV !== "production"`), para a Shopee falsa da verificação local.
- A página pública nunca mostra codinome. CPF e chave Pix: só o próprio membro e administradores.
- Nada de "em breve": o que não funciona não aparece. Textos em português do Brasil.
- Next 16: `searchParams`/`params` são Promise; ler `node_modules/next/dist/docs/` antes de usar API nova (`after`, `generateMetadata`).
- Testes: `npx vitest run` e `npx supabase test db` (Docker e Supabase local de pé; `export PATH=/usr/local/bin:$PATH`).
- Migrações só vão para produção com o OK do dono (`npx supabase migration list --linked` antes do push).
- Campos da API da Shopee vêm de fontes de terceiros: ficam só em `lib/afiliados/shopee.ts` e nas respostas de exemplo, para trocar num lugar só quando o dono tiver acesso à documentação oficial.

## Review Focus

1. Valores da Shopee como texto com 0 a 3 casas ou como número (`"12.3"`, `"0.005"`, `7`) viram centavos certos, e a parte do membro arredonda para baixo. Testes na Task 4 (`paraCentavos`) e na Task 3 (parte de 1 centavo a 50% = 0).
2. `utmContent` vazio, com hífens sobrando (`"ABCDEFGH-JKLMNPQR---"`), em minúsculas ou com código inexistente: o item é ignorado e a busca segue. Testes na Task 4 (`lerUtm`) e na Task 3 (código inexistente).
3. "Marcar como pago" clicado duas vezes, ou uma venda liberada entre abrir a lista e clicar: o banco recusa e nada é pago em dobro. Teste na Task 3 (`afiliados_valor_mudou`).
4. Programa fechado com afiliados existentes: eles continuam vendo a aba, link novo é recusado, o link público leva ao link normal e compra depois do fechamento não credita. Testes nas Tasks 2, 3, 6 e 9.
5. Seis itens na barra de baixo em 320px sem estourar nem cortar texto. Teste na Task 6 (grade de 6 colunas só com a aba) e checagem medida na Task 12.

---

### Task 1: Dados do afiliado — CPF, Pix e formatos

**Files:**
- Create: `lib/afiliados/cpf.ts`, `lib/afiliados/pix.ts`, `lib/afiliados/formato.ts`
- Test: `lib/afiliados/cpf.test.ts`, `lib/afiliados/pix.test.ts`, `lib/afiliados/formato.test.ts`

**Interfaces:**
- Produces:
  - `limparCpf(s: string): string` (só dígitos); `cpfValido(s: string): boolean` (11 dígitos, não todos iguais, dígitos verificadores); `mascararCpf(cpf: string): string` → `"***.456.789-**"`; `formatarCpf(cpf: string): string` → `"123.456.789-09"`.
  - `type TipoPix = "cpf" | "email" | "telefone" | "aleatoria"`; `TIPOS_PIX: { valor: TipoPix; rotulo: string }[]` (rótulos "CPF", "E-mail", "Telefone", "Chave aleatória"); `normalizarChavePix(tipo: TipoPix, chave: string): string | null` (null = inválida).
  - `formatarReais(centavos: number): string` → `"R$ 1.234,56"` (espaço comum, não NBSP; negativo `"-R$ 12,00"`); `formatarData(iso: string): string` → `"dd/mm/aaaa"` em `America/Sao_Paulo`; `reaisParaCentavos(s: string): number | null` (aceita `"50"`, `"50,00"`, `"1.234,5"`).

- [ ] **Step 1: Write the failing tests**

```ts
// cpf.test.ts
expect(cpfValido("529.982.247-25")).toBe(true);
expect(cpfValido("52998224726")).toBe(false);
expect(cpfValido("111.111.111-11")).toBe(false);
expect(cpfValido("5299822472")).toBe(false);
expect(mascararCpf("52998224725")).toBe("***.982.247-**");
expect(formatarCpf("52998224725")).toBe("529.982.247-25");
// pix.test.ts
expect(normalizarChavePix("cpf", "529.982.247-25")).toBe("52998224725");
expect(normalizarChavePix("cpf", "123")).toBeNull();
expect(normalizarChavePix("email", " Ana@Exemplo.COM ")).toBe("ana@exemplo.com");
expect(normalizarChavePix("email", "ana@")).toBeNull();
expect(normalizarChavePix("telefone", "(11) 98765-4321")).toBe("+5511987654321");
expect(normalizarChavePix("telefone", "+55 11 3456-7890")).toBe("+551134567890");
expect(normalizarChavePix("telefone", "98765-4321")).toBeNull();
expect(normalizarChavePix("aleatoria", "123E4567-E89B-42D3-A456-426614174000")).toBe("123e4567-e89b-42d3-a456-426614174000");
expect(normalizarChavePix("aleatoria", "xyz")).toBeNull();
// formato.test.ts
expect(formatarReais(123456)).toBe("R$ 1.234,56");
expect(formatarReais(0)).toBe("R$ 0,00");
expect(formatarReais(-1200)).toBe("-R$ 12,00");
expect(formatarData("2026-12-08T02:30:00Z")).toBe("07/12/2026");
expect(reaisParaCentavos("50")).toBe(5000);
expect(reaisParaCentavos("1.234,5")).toBe(123450);
expect(reaisParaCentavos("abc")).toBeNull();
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados`
Expected: FAIL, módulos inexistentes.

- [ ] **Step 3: Implement the three files**

`formatarReais` usa `Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })` e troca ` ` por espaço; o sinal vem antes de "R$".

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run lib/afiliados`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados
git commit -m "feat(afiliados): CPF, chave Pix e formatos de dinheiro e data"
```

---

### Task 2: Banco — cadastro, períodos, links e cliques

**Files:**
- Create: `supabase/migrations/20261208000000_afiliados.sql`
- Create: `supabase/tests/afiliados.test.sql`

**Interfaces:**
- Produces (tabelas; todas com RLS ligado; `revoke all ... from anon, authenticated`; membros só leem, nunca escrevem direto):
  - `afiliados`: `id uuid pk`, `user_id uuid unique references profiles(id) on delete set null`, `codigo text unique not null` (regex), `nome_completo text` (5–120), `cpf text` (`cpf_valido`; índice único parcial `where cpf is not null`), `pix_tipo text` (`cpf|email|telefone|aleatoria`), `pix_chave text` (≤ 140), `termos_versao int not null`, `termos_aceitos_em timestamptz not null`, `dados_autorizados_em timestamptz not null`, `ultimo_pagamento_em timestamptz`, `dados_apagados_em timestamptz`, `criado_em timestamptz default now()`; check: `dados_apagados_em is not null or (nome_completo, cpf, pix_tipo, pix_chave) todos não nulos`. Select: `user_id = auth.uid() or eh_admin()`.
  - `afiliados_periodos`: `id bigint identity pk`, `afiliado_id uuid references afiliados on delete cascade` (nulo só em `abertura`), `tipo text check in ('participacao','suspensao','abertura')`, `inicio timestamptz not null default now()`, `fim timestamptz` (≥ inicio). Índice único parcial: um período aberto por `(coalesce(afiliado_id, '00000000-0000-0000-0000-000000000000'), tipo) where fim is null`. Select: admin.
  - `afiliados_links`: `id uuid pk`, `afiliado_id uuid not null references afiliados on delete cascade`, `produto_id uuid references loja_produtos(id) on delete set null`, `ref text unique not null` (regex), `link_curto text` (`^https://([a-z0-9-]+\.)*shopee\.com\.br/[^[:space:]]+$`, ≤ 300), `criado_em`; `unique (afiliado_id, produto_id)`. Select: dono do afiliado ou admin.
  - `afiliados_cliques`: `id bigint identity pk`, `link_id uuid not null references afiliados_links on delete cascade`, `dia date not null`, `visitante text not null` (`^[0-9a-f]{64}$`), `criado_em`; `unique (link_id, dia, visitante)`. Sem select para membros (só pelas funções).
  - `public.config`: insere `afiliados_porcentagem = '50'` e `afiliados_minimo_centavos = '5000'`.
  - `notificacoes_tipo_check` recriado com a lista de `20261203030000_recuperacao.sql` + `'afiliados'`.
- Produces (funções `security definer`, `set search_path = ''`; `revoke ... from public, anon`):
  - `cpf_valido(text) returns boolean` (immutable; mesmas regras de `cpfValido`).
  - Internas (sem grant): `afiliados_aberto() returns boolean` (existe `abertura` com `fim is null`); `afiliado_ativo(uuid) returns boolean` (participação aberta); `afiliado_suspenso(uuid) returns boolean` (suspensão aberta).
  - `afiliado_creditavel(p_afiliado uuid, p_em timestamptz) returns boolean` — grant `service_role`. Verdadeiro só se `p_em` cai numa participação **e** numa abertura e fora de qualquer suspensão (`inicio <= p_em and (fim is null or p_em < fim)`).
  - Grant `authenticated`:
    - `afiliados_estado() returns table(aberto boolean, porcentagem int, minimo_centavos int, conexao_ok boolean)`.
    - `meu_afiliado() returns table(id uuid, codigo text, nome_completo text, cpf text, pix_tipo text, pix_chave text, termos_versao int, ativo boolean, suspenso boolean, entrou_em timestamptz)` (zero linhas se não é afiliado; `entrou_em` = início da participação mais recente).
    - `afiliado_entrar(p_nome text, p_cpf text, p_pix_tipo text, p_pix_chave text, p_termos_versao int) returns text` (o código). Exige `eh_membro()` e `rito_etapa = 'completo'` (senão `afiliado_nao_autorizado`, 42501) e programa aberto (`afiliados_fechado`, P0001); dados inválidos → `afiliado_dados_invalidos` (22023); CPF de outro afiliado → `afiliado_cpf_em_uso` (23505). Primeira vez: cria o cadastro com código novo. Volta: mantém código, atualiza dados e termos, abre nova participação. Já ativo: só atualiza.
    - `afiliado_atualizar_dados(p_nome text, p_cpf text, p_pix_tipo text, p_pix_chave text) returns void` — dono, mesmo com o programa fechado ou fora dele.
    - `afiliado_aceitar_termos(p_versao int) returns void`.
    - `afiliado_sair() returns void` — fecha a participação aberta.
    - `afiliado_link(p_produto uuid) returns table(codigo text, ref text, link_curto text)` — exige programa aberto, participação aberta, sem suspensão e produto publicado (`afiliado_link_recusado`, P0001); cria a linha com `ref` novo na primeira vez.
    - `afiliado_link_salvar(p_ref text, p_link_curto text) returns void` — só o dono, só se `link_curto` ainda é nulo.
    - `meus_cliques() returns table(link_id uuid, produto_id uuid, cliques bigint)`.
  - Gatilhos: `after update of suspenso on profiles` abre/fecha o período `suspensao` do afiliado da pessoa; `before delete on profiles` fecha a participação aberta (a suspensão aberta fica, e com ela o bloqueio do pagamento).

- [ ] **Step 1: Write the failing pgTAP tests** (`supabase/tests/afiliados.test.sql`, no estilo de `convites.test.sql`: usuários semeados, `set local role authenticated` + `request.jwt.claims` para agir como cada um)

Casos (cada um um `is`/`ok`/`throws_ok`):
- `cpf_valido('52998224725')` verdadeiro; `'11111111111'` e `'52998224726'` falsos.
- Programa fechado: `afiliado_entrar` de A → `afiliados_fechado`. Abrir (inserir `abertura` como dono do banco).
- A entra → código casa a regex; `meu_afiliado()` de A: `ativo = true`, `termos_versao = 1`.
- D (rito incompleto) e E (suspenso) → `afiliado_nao_autorizado`.
- B entra com o CPF de A → `afiliado_cpf_em_uso`; CPF inválido → `afiliado_dados_invalidos`; `pix_tipo = 'boleto'` → `afiliado_dados_invalidos`.
- B não lê o cadastro de A: `select count(*) from afiliados` como B = 1 (só o dele); admin F vê 2.
- B não consegue `update afiliados` nem `insert afiliados_links` direto (erro de permissão).
- `afiliado_link(produto publicado)` de A devolve `ref` com a regex e `link_curto` nulo; chamar de novo devolve o mesmo `ref`.
- `afiliado_link(produto não publicado)` → `afiliado_link_recusado`.
- `afiliado_link_salvar` de B no `ref` de A não altera nada; de A grava; segunda gravação não troca.
- Suspender A (`update profiles set suspenso = true`) cria período `suspensao` aberto; `afiliado_link` de A → `afiliado_link_recusado`; tirar a suspensão fecha o período.
- `afiliado_creditavel(A, now())` verdadeiro; com a abertura fechada → falso; para um instante dentro de uma suspensão passada → falso.
- Fechar o programa: `afiliado_link` de A → `afiliado_link_recusado`; `meu_afiliado()` de A ainda devolve a linha; `afiliado_atualizar_dados` de A funciona.
- `afiliado_sair` de A → `ativo = false`; `afiliado_entrar` de novo (programa reaberto) mantém o mesmo código.
- `meus_cliques()` de A conta 2 cliques inseridos como dono do banco no link de A; B vê zero linhas.
- Apagar o usuário de A (`delete from auth.users`): o cadastro fica com `user_id` nulo e a participação fechada.
- Inserir notificação com `tipo = 'afiliados'` passa.

- [ ] **Step 2: Run to see them fail**

Run: `export PATH=/usr/local/bin:$PATH && npx supabase test db`
Expected: FAIL em `afiliados.test.sql` (funções e tabelas inexistentes); os outros arquivos passam.

- [ ] **Step 3: Write the migration**

Código e `ref` com laço que sorteia até não colidir, como `convite_criar`. `afiliado_entrar` trava a linha do perfil `for update` antes de criar, para dois cliques não criarem dois cadastros.

- [ ] **Step 4: Run to see them pass**

Run: `npx supabase db reset && npx supabase test db`
Expected: PASS em todos os arquivos.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261208000000_afiliados.sql supabase/tests/afiliados.test.sql
git commit -m "feat(afiliados): banco do cadastro, períodos, links e cliques"
```

---

### Task 3: Banco — vendas, descontos, pagamentos e guarda dos dados

**Files:**
- Create: `supabase/migrations/20261208010000_afiliados_lancamentos.sql`
- Create: `supabase/tests/afiliados_lancamentos.test.sql`

**Interfaces:**
- Consumes: tabelas e funções da Task 2.
- Produces (tabelas, RLS; select do dono do afiliado ou admin, salvo onde dito):
  - `afiliados_pagamentos`: `id uuid pk`, `afiliado_id uuid not null`, `valor_centavos bigint > 0`, `pago_em timestamptz default now()`, `pago_por uuid references profiles on delete set null`.
  - `afiliados_vendas`: `id uuid pk`, `afiliado_id uuid not null`, `link_id uuid references afiliados_links on delete set null`, `conversao_id text`, `pedido_id text`, `item_id text`, `unique (conversao_id, pedido_id, item_id)`, `item_nome text`, `compra_em timestamptz`, `estado text check in ('a_confirmar','liberada','cancelada')`, `porcentagem smallint` (1–100, fixada na primeira vez), `comissao_escola_centavos bigint >= 0`, `comissao_centavos bigint >= 0` (congela quando liberada), `liberada_em timestamptz`, `ajustado_centavos bigint default 0`, `pagamento_id uuid references afiliados_pagamentos`, `criada_em`, `atualizada_em`.
  - `afiliados_ajustes`: `id uuid pk`, `afiliado_id uuid not null`, `venda_id uuid references afiliados_vendas`, `valor_centavos bigint <> 0`, `motivo text not null`, `pagamento_id uuid references afiliados_pagamentos`, `criado_em`.
  - `afiliados_buscas`: `id bigint identity pk`, `inicio timestamptz default now()`, `fim timestamptz`, `conversoes int`, `itens int`, `erro text`. Select: admin.
- Produces (funções `security definer`, `set search_path = ''`):
  - Interna: `afiliado_saldo(uuid) returns table(liberado bigint, a_confirmar bigint)`. Liberado = Σ `comissao_centavos` das vendas com `liberada_em` e sem `pagamento_id` + Σ ajustes sem `pagamento_id`. A confirmar = Σ `comissao_centavos` com `estado = 'a_confirmar'` e sem `liberada_em`.
  - `meu_saldo() returns table(liberado bigint, a_confirmar bigint)` — grant `authenticated`.
  - Grant `service_role`:
    - `afiliados_registrar_conexao() returns void` — grava `config afiliados_conexao_ok_em = now()`.
    - `afiliados_registrar_itens(p_itens jsonb) returns int` — cada item `{conversao_id, pedido_id, item_id, item_nome, compra_em, codigo, ref, estado, motivo ('cancelado'|'fraude'|null), comissao_escola_centavos, reembolso (bool)}`; devolve quantos gravou. Regras abaixo.
    - `afiliados_apagar_dados_vencidos() returns int` — zera nome, CPF e Pix e grava `dados_apagados_em` de quem não tem participação aberta, nem venda `a_confirmar`, e cuja maior data entre `ultimo_pagamento_em` e o fim da última participação passou de 5 anos.
  - Grant `authenticated`, só admin (`eh_admin()`, senão 42501):
    - `afiliados_config_salvar(p_porcentagem int, p_minimo_centavos int) returns void`.
    - `afiliados_abrir(p_abrir boolean) returns void` — abrir exige `afiliados_conexao_ok_em` (`afiliados_sem_conexao`, P0001); abre ou fecha o período `abertura`; idempotente.
    - `afiliados_resumo() returns table(afiliado_id uuid, codinome text, entrou_em timestamptz, situacao text, liberado bigint, a_confirmar bigint, cliques bigint, vendas bigint)`; `situacao` ∈ `ativo|saiu|suspenso|conta_apagada`.
    - `afiliados_a_pagar() returns table(afiliado_id uuid, codinome text, nome_completo text, cpf text, pix_tipo text, pix_chave text, valor_centavos bigint, motivo text)` — saldo liberado > 0, sem suspensão aberta, e (saldo ≥ mínimo, ou `motivo = 'saida'` sem participação aberta, ou `motivo = 'conta_apagada'` com `user_id` nulo).
    - `afiliados_marcar_pago(p_afiliado uuid, p_valor bigint) returns uuid` — trava o cadastro `for update`; se o saldo liberado ≠ `p_valor` ou ≤ 0 → `afiliados_valor_mudou` (P0001); cria o pagamento, põe `pagamento_id` nas vendas liberadas e ajustes ainda sem pagamento, grava `ultimo_pagamento_em` e, se `user_id` existe, insere aviso `tipo 'afiliados'`, título "Comissão paga", corpo "Enviamos {R$ valor} para a sua chave Pix.", `href '/afiliados/resultados'`, `dia current_date`, `on conflict do nothing`.

Regras de `afiliados_registrar_itens` (por item, `for update` na venda existente):
1. Afiliado pelo `codigo`; não existe → ignora. Link pelo `ref` do mesmo afiliado (pode faltar → `link_id` nulo).
2. Venda nova: se `afiliado_creditavel(afiliado, compra_em)` é falso, ignora. Senão insere com a porcentagem atual da config, `comissao_centavos = floor(escola × pct / 100)` e `liberada_em = now()` se `estado = 'liberada'`.
3. Venda existente ainda não liberada: atualiza estado, comissão da Escola e `comissao_centavos` recalculado com a porcentagem guardada; grava `liberada_em` se virou liberada.
4. Venda já liberada: `efetivo = 0` se cancelada, senão o valor recalculado; `delta = efetivo − (comissao_centavos + ajustado_centavos)`; se `delta ≠ 0`, insere ajuste com motivo e soma em `ajustado_centavos`. `comissao_centavos` não muda. Motivos: fraude → "Venda barrada pela Shopee por suspeita de fraude."; cancelada → "Pedido cancelado na Shopee."; delta < 0 com reembolso → "Reembolso parcial informado pela Shopee."; delta < 0 → "Comissão reduzida pela Shopee."; delta > 0 → "Correção da comissão informada pela Shopee."

- [ ] **Step 1: Write the failing pgTAP tests**

Casos:
- Item com código inexistente → retorno 0, nenhuma venda.
- Item `a_confirmar`, escola 1001 centavos, 50% → venda com `comissao_centavos = 500`; `meu_saldo()` = (0, 500).
- Escola 1 centavo a 50% → `comissao_centavos = 0`.
- Mudar a porcentagem para 30 e reenviar o mesmo item → continua 50% e 500 (sem duplicar: `count = 1`).
- Mesmo item `liberada` → `liberada_em` preenchido; saldo (500, 0).
- Mesmo item `cancelada` com motivo `fraude` → ajuste −500 com o motivo de fraude; saldo (0, 0); venda segue com `comissao_centavos = 500`.
- Reembolso parcial depois de liberada (escola 1001 → 601) → ajuste −200 "Reembolso parcial informado pela Shopee."; reenviar igual não cria outro ajuste.
- Compra com `compra_em` antes da entrada, durante suspensão passada, depois da saída ou depois do fechamento → ignorada.
- `afiliados_a_pagar()` como admin: afiliado com 6000 liberado aparece (`minimo`); com 4000 não; com 4000 e fora do programa aparece (`saida`); suspenso com 6000 não aparece; com saldo negativo não aparece; membro comum → 42501.
- `afiliados_marcar_pago(A, 6000)` → pagamento criado, saldo liberado 0, vendas com `pagamento_id`, aviso `afiliados` para A; segunda chamada com 6000 → `afiliados_valor_mudou`; chamada com valor desatualizado (nova venda liberada no meio) → `afiliados_valor_mudou`.
- Venda paga e depois cancelada → ajuste negativo sem pagamento; saldo liberado negativo; fora da lista.
- `afiliados_abrir(true)` sem conexão → `afiliados_sem_conexao`; depois de `afiliados_registrar_conexao()` (como `service_role`) abre; `afiliados_estado()` mostra `aberto = true, conexao_ok = true`.
- `afiliados_config_salvar(0, 5000)` → erro de dado inválido; `(40, 2000)` grava e `afiliados_estado()` reflete.
- `afiliados_apagar_dados_vencidos()`: quem saiu e recebeu o último pagamento há 5 anos e 1 dia tem nome, CPF e Pix apagados e as vendas mantidas; quem recebeu há 4 anos fica; quem tem venda `a_confirmar` fica.
- `afiliados_resumo()` como admin traz `situacao` certa para ativo, saiu, suspenso e conta apagada.

- [ ] **Step 2: Run to see them fail**

Run: `npx supabase test db`
Expected: FAIL em `afiliados_lancamentos.test.sql`.

- [ ] **Step 3: Write the migration**

- [ ] **Step 4: Run to see them pass**

Run: `npx supabase db reset && npx supabase test db`
Expected: PASS em todos os arquivos.

- [ ] **Step 5: Commit**

```bash
git add supabase/migrations/20261208010000_afiliados_lancamentos.sql supabase/tests/afiliados_lancamentos.test.sql
git commit -m "feat(afiliados): banco das vendas, descontos, pagamentos e guarda dos dados"
```

---

### Task 4: Shopee — cliente, leitura das conversões e endereço do produto

**Files:**
- Create: `lib/afiliados/shopee.ts`, `lib/afiliados/conversao.ts`, `lib/afiliados/urlProduto.ts`
- Create: `lib/afiliados/__exemplos__/link-curto.json`, `lib/afiliados/__exemplos__/conversoes-pagina1.json`, `lib/afiliados/__exemplos__/conversoes-pagina2.json`, `lib/afiliados/__exemplos__/erro.json`
- Test: `lib/afiliados/shopee.test.ts`, `lib/afiliados/conversao.test.ts`, `lib/afiliados/urlProduto.test.ts`

**Interfaces:**
- Produces (`shopee.ts`, sem `server-only` para o job poder empacotar):
  - `URL_SHOPEE = "https://open-api.affiliate.shopee.com.br/graphql"`.
  - `credenciaisShopee(env = process.env): { appId: string; segredo: string } | null`.
  - `assinatura(appId: string, timestamp: number, corpo: string, segredo: string): string` — hex de `sha256(appId + timestamp + corpo + segredo)`.
  - `class ErroShopee extends Error { codigo?: number }`.
  - `type ConversaoShopee = { conversionId: string; purchaseTime: number; utmContent: string | null; totalCommission: string; netCommission: string; orders: { orderId: string; orderStatus: string; items: { itemId: string; itemName: string; itemTotalCommission: string; refundAmount: string; fraudStatus: string }[] }[] }`.
  - `criarClienteShopee(cred, opcoes?: { fetch?: typeof fetch; url?: string; agora?: () => number }): ClienteShopee` com `gerarLinkCurto(origem: string, subIds: string[]): Promise<string>` e `conversoes(inicio: Date, fim: Date): Promise<ConversaoShopee[]>` (todas as páginas, `limit: 500`, seguindo `pageInfo.scrollId` enquanto `hasNextPage`). URL: `opcoes.url ?? (NODE_ENV !== "production" && SHOPEE_API_URL) ?? URL_SHOPEE`. Cabeçalho `Authorization: SHA256 Credential=<appId>, Timestamp=<segundos>, Signature=<assinatura>`; `AbortSignal.timeout(15000)`; resposta com `errors` ou HTTP ≠ 200 → `ErroShopee`. IDs numéricos viram texto.
- Produces (`conversao.ts`):
  - `CODIGO_AFILIADO = /^[A-HJ-NP-Z2-9]{8}$/`.
  - `lerUtm(utm: string | null): { codigo: string; ref: string } | null` — separa por `-`, descarta vazios, exige as duas primeiras partes na regex (sem mudar caixa).
  - `paraCentavos(v: string | number | null | undefined): number` — decimal exato, arredonda a 3ª casa para cima a partir de 5; vazio/nulo/inválido → 0.
  - `estadoDoItem(orderStatus: string, fraudStatus: string): "a_confirmar" | "liberada" | "cancelada"` — `FRAUD` ou `CANCELLED` → cancelada; `COMPLETED` → liberada; resto → a_confirmar.
  - `type ItemLancamento` = o objeto que `afiliados_registrar_itens` recebe (Task 3).
  - `itensDaConversao(c: ConversaoShopee): ItemLancamento[]` — sem utm válido → `[]`. Comissão da Escola do item = `round(paraCentavos(itemTotalCommission) × net/total)` (fator 1 se `total = 0`; limitado a 0–1). `motivo`: `fraude` se `FRAUD`, `cancelado` se `CANCELLED`, senão null. `reembolso = paraCentavos(refundAmount) > 0`. `compra_em` = ISO de `purchaseTime` em segundos.
- Produces (`urlProduto.ts`):
  - `urlCanonica(url: string): string | null` — `shopee.com.br` (com ou sem `www.`) com `/product/<loja>/<item>` ou `…-i.<loja>.<item>` → `https://shopee.com.br/product/<loja>/<item>`; outro → null.
  - `resolverUrlProduto(link: string, f = fetch): Promise<string | null>` — se já canônica, devolve; se `s.shopee.com.br`, segue até 5 redirecionamentos com `redirect: "manual"` lendo `Location`; falha → null (quem chama usa o link da Loja como origem).

- [ ] **Step 1: Write the failing tests**

```ts
// shopee.test.ts
expect(assinatura("123", 1700000000, '{"query":"x"}', "seg")).toBe(createHash("sha256").update('1231700000000{"query":"x"}seg').digest("hex"));
// gerarLinkCurto: o fetch falso recebe Authorization no formato acima e corpo com originUrl e subIds; devolve o shortLink do exemplo.
// conversoes: duas páginas — a 2ª chamada leva o scrollId da 1ª; retorna as conversões das duas, conversionId como texto.
// erro.json (com "errors") → rejeita com ErroShopee; HTTP 500 → ErroShopee.
// credenciaisShopee({}) === null; credenciaisShopee({ SHOPEE_APP_ID: "1", SHOPEE_SECRET: "s" }) → { appId: "1", segredo: "s" }.
// conversao.test.ts
expect(lerUtm("ABCDEFGH-JKLMNPQR")).toEqual({ codigo: "ABCDEFGH", ref: "JKLMNPQR" });
expect(lerUtm("ABCDEFGH-JKLMNPQR---")).toEqual({ codigo: "ABCDEFGH", ref: "JKLMNPQR" });
expect(lerUtm("abcdefgh-jklmnpqr")).toBeNull();
expect(lerUtm("")).toBeNull();
expect(lerUtm(null)).toBeNull();
expect(lerUtm("ABCDEFGH")).toBeNull();
expect(paraCentavos("12.34")).toBe(1234);
expect(paraCentavos("12.3")).toBe(1230);
expect(paraCentavos("0.005")).toBe(1);
expect(paraCentavos("0.004")).toBe(0);
expect(paraCentavos(7)).toBe(700);
expect(paraCentavos("")).toBe(0);
expect(estadoDoItem("COMPLETED", "UNVERIFIED")).toBe("liberada");
expect(estadoDoItem("COMPLETED", "FRAUD")).toBe("cancelada");
expect(estadoDoItem("PENDING", "UNVERIFIED")).toBe("a_confirmar");
expect(estadoDoItem("UNPAID", "UNVERIFIED")).toBe("a_confirmar");
expect(estadoDoItem("CANCELLED", "UNVERIFIED")).toBe("cancelada");
// itensDaConversao com conversoes-pagina1.json: conversão com 2 pedidos e 3 itens → 3 itens; total "10.00", net "9.00", item "5.00" → 450;
// conversão sem utmContent → [].
// urlProduto.test.ts
expect(urlCanonica("https://shopee.com.br/Incenso-Nirvana-i.123456.789012?sp_atk=x")).toBe("https://shopee.com.br/product/123456/789012");
expect(urlCanonica("https://www.shopee.com.br/product/123456/789012")).toBe("https://shopee.com.br/product/123456/789012");
expect(urlCanonica("https://exemplo.com/product/1/2")).toBeNull();
// resolverUrlProduto("https://s.shopee.com.br/abc", fetchFalso) com 302 → Location de produto → URL canônica; 3 saltos funcionam; 6 saltos → null; erro de rede → null.
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados`
Expected: FAIL nos três arquivos novos.

- [ ] **Step 3: Implement**

As duas operações GraphQL ficam como constantes em `shopee.ts`, com um comentário: "campos de fontes de terceiros; conferir na documentação oficial do portal".

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run lib/afiliados`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados
git commit -m "feat(afiliados): cliente da Shopee, leitura das conversões e endereço do produto"
```

---

### Task 5: Busca diária das vendas

**Files:**
- Create: `lib/afiliados/sincronizar.ts`, `jobs/afiliados-vendas.ts`
- Modify: `package.json` (`build:avisos` ganha o terceiro esbuild → `api/afiliados-vendas.mjs`), `vercel.json` (função + schedule `vendas-afiliados`, `0 7 * * *`); o bundle `api/afiliados-vendas.mjs` é versionado como os outros dois
- Test: `lib/afiliados/sincronizar.test.ts`

**Interfaces:**
- Consumes: `ClienteShopee`, `itensDaConversao` (Task 4); `afiliados_registrar_itens`, `afiliados_apagar_dados_vencidos`, tabela `afiliados_buscas` (Task 3).
- Produces:
  - `type BancoBusca = { haAfiliados(): Promise<boolean>; iniciar(): Promise<number>; registrar(itens: ItemLancamento[]): Promise<number>; terminar(id: number, r: { conversoes: number; itens: number; erro?: string }): Promise<void>; apagarVencidos(): Promise<number> }`.
  - `bancoSupabase(sb: SupabaseClient): BancoBusca`.
  - `sincronizarVendas(d: { banco: BancoBusca; shopee: ClienteShopee | null; agora: Date }): Promise<{ conversoes: number; itens: number; erro?: string }>`.

Comportamento: sem afiliados → só `apagarVencidos`, sem registro de busca. Com afiliados: `iniciar`; sem credenciais → `terminar` com erro "Credenciais da Shopee ausentes."; senão baixa **todas** as páginas antes de gravar (o `scrollId` vence em 30 s), registra em lotes de 200, `terminar` com as contagens; qualquer erro → `terminar` com a mensagem e segue para `apagarVencidos`. O job registra o resultado no log e só lança se o próprio banco falhar.

- [ ] **Step 1: Write the failing tests**

```ts
// banco falso grava chamadas; shopee falso devolve 450 conversões (2 páginas internas, já juntas)
// sem afiliados → banco.iniciar não chamado; apagarVencidos chamado 1 vez
// shopee null → terminar(id, { conversoes: 0, itens: 0, erro: "Credenciais da Shopee ausentes." })
// conversoes(inicio, fim) recebe inicio = agora − 90 dias e fim = agora
// 450 conversões com 1 item válido cada → registrar chamado 3 vezes (200, 200, 50); terminar com { conversoes: 450, itens: 450 }
// conversões sem utm não vão para registrar
// shopee.conversoes rejeita ErroShopee("limite") → terminar com erro "limite"; apagarVencidos ainda chamado; nada registrado
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados/sincronizar.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `sincronizar.ts` and the job**

O job segue `jobs/avisos-loja.ts`: `handleSchedule`, cliente com `SUPABASE_SERVICE_ROLE_KEY`, `credenciaisShopee()`.

- [ ] **Step 4: Run tests and build the bundle**

Run: `npx vitest run lib/afiliados && npm run build:avisos`
Expected: PASS; `api/afiliados-vendas.mjs` gerado sem erro.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados/sincronizar.ts lib/afiliados/sincronizar.test.ts jobs/afiliados-vendas.ts package.json vercel.json api/afiliados-vendas.mjs
git commit -m "feat(afiliados): busca diária das vendas na Shopee"
```

---

### Task 6: Estado do programa, Termos, Como funciona, aba e barra de baixo

**Files:**
- Create: `lib/afiliados/estado.ts`, `lib/afiliados/termos.ts`, `lib/origem.ts`
- Create: `app/(app)/afiliados/page.tsx`, `app/(app)/afiliados/termos/page.tsx`, `app/(app)/afiliados/como-funciona/page.tsx`
- Create: `public/arte/paginas/afiliados.webp`, `public/arte/cartoes/{como-funciona,produtos-fisicos,resultados,divulgue,comissoes,fortaleca}.webp` (gerados)
- Modify: `scripts/gerar-arte.mjs` (RECORTES), `components/nav/Navegacao.tsx`, `components/nav/icones.tsx` (`IconeAfiliados`, elo de corrente como no mockup), `app/(app)/layout.tsx`, `app/(app)/convites/page.tsx` (usa `origemDe`)
- Test: `lib/afiliados/estado.test.ts`, `components/nav/Navegacao.test.ts`, `lib/origem.test.ts`

**Interfaces:**
- Consumes: `afiliados_estado`, `meu_afiliado`, `meu_saldo` (Tasks 2–3); `credenciaisShopee` (Task 4).
- Produces:
  - `origemDe(h: Headers): string` — `x-forwarded-proto` + `host`, `http` para localhost (mesma regra da página de convites, que passa a usá-la).
  - `VERSAO_TERMOS = 1`; `secoesDosTermos(p: { porcentagem: number; minimoCentavos: number }): { titulo: string; paragrafos: string[] }[]` — seções: Objeto; Quem pode participar; Cadastro e dados; Comissão (porcentagem vigente, base = comissão que a Shopee paga à Escola, todos os itens da compra); Quando a comissão é liberada (pedido concluído na Shopee); Descontos por cancelamento, fraude ou reembolso, saldo negativo; Pagamento (mensal, Pix na chave em nome do afiliado, mínimo vigente, exceções da saída e da conta apagada); Práticas proibidas (spam, compra de avaliações, se passar pela Escola, anúncios com o nome da Escola, links em sites de cupom sem autorização); Suspensão e saída; Dados guardados, quem vê e por quanto tempo (5 anos); Mudanças nos Termos (novo aceite). Linguagem de contrato, sem prometer valor.
  - `type EstadoPrograma = { aberto: boolean; porcentagem: number; minimoCentavos: number; conexaoOk: boolean; credenciais: boolean }`; `type MeuAfiliado = { id; codigo; nomeCompleto; cpf; pixTipo: TipoPix; pixChave; termosVersao: number; ativo: boolean; suspenso: boolean; entrouEm: string; liberado: number; aConfirmar: number }`.
  - `lerEstadoPrograma(sb): Promise<EstadoPrograma>` — `aberto` efetivo = banco aberto **e** credenciais presentes.
  - `lerMeuAfiliado(sb): Promise<MeuAfiliado | null>`.
  - `podeVerPrograma(e: EstadoPrograma, a: MeuAfiliado | null, papel: "membro" | "admin"): boolean` — aberto, ou já afiliado, ou admin (prévia antes de abrir).
  - `podeGerarLinks(e, a, suspensoPerfil: boolean): boolean` — aberto, afiliado ativo, sem suspensão e `termosVersao >= VERSAO_TERMOS`.
  - `exigirPrograma(): Promise<{ s; estado; afiliado }>` — `exigirMembro()` + `notFound()` se `!podeVerPrograma`. Toda página de `/afiliados` usa.
  - `Navegacao` ganha prop `afiliados?: boolean`; com ela, item "Afiliados" (`/afiliados`, `IconeAfiliados`) depois de Loja e a grade do celular passa a `grid-cols-6`; abaixo de 380px o texto do item cai para `text-[0.5rem]` e `tracking-normal`.

Página `/afiliados`, de cima para baixo como o mockup: `TopoPagina` "Programa de Afiliados" / "Divulgue, compartilhe e receba por cada venda realizada." com a arte; três ícones (Divulgue nossos produtos · Receba comissões · Fortaleça a Escola); ação principal:
- não afiliado e aberto → botão "Tornar-se afiliado" → `/afiliados/cadastro`;
- não afiliado e fechado (só admin vê) → "Prévia: o programa está fechado para os membros.";
- afiliado ativo → caixa com "Saldo liberado" e "A confirmar" (`formatarReais`);
- afiliado com Termos antigos → aviso "Os Termos do Programa mudaram. Leia e aceite para voltar a gerar links." com link para `/afiliados/termos`;
- afiliado que saiu → "Você saiu do programa." e, se aberto, "Voltar ao programa" → `/afiliados/cadastro`.

Depois: cartão "Como funciona" ("Entenda as regras, comissões e boas práticas de divulgação.") → `/afiliados/como-funciona`; título "Produtos disponíveis para afiliação" com só o cartão "Produtos físicos" ("Baralhos, livros, amuletos e mais") → `/afiliados/produtos`; para afiliados, cartão "Meus resultados" ("Acompanhe seus cliques, vendas e comissões") → `/afiliados/resultados`.

`/afiliados/como-funciona`: 5 passos em linguagem simples (entrar, gerar o link, a pessoa compra pela Shopee, a venda é confirmada quando o pedido é concluído, pagamento mensal por Pix a partir do mínimo vigente) + link para os Termos. `/afiliados/termos`: `secoesDosTermos` com a versão e, para afiliado com versão antiga, o formulário de aceite da Task 7.

Arte: recortar de `docs/design/mockups/afiliados.webp` (740 px de largura): Anúbis do topo (~x 0–300, y 140–440) → `paginas/afiliados.webp`; pergaminho de "Como funciona" (~x 30–280, y 670–815); arte de "Produtos físicos" (~x 500–715, y 925–1065); gráfico de "Meus resultados" (~x 40–235, y 1245–1380); os três ícones (~y 425–475, em x 125–180, 360–415, 575–645). Ajustar os números olhando cada recorte gerado.

- [ ] **Step 1: Write the failing tests**

```ts
// estado.test.ts
const aberto = { aberto: true, porcentagem: 50, minimoCentavos: 5000, conexaoOk: true, credenciais: true };
const fechado = { ...aberto, aberto: false };
const ativo = { /* MeuAfiliado */ ativo: true, suspenso: false, termosVersao: 1 } as MeuAfiliado;
expect(podeVerPrograma(fechado, null, "membro")).toBe(false);
expect(podeVerPrograma(fechado, ativo, "membro")).toBe(true);
expect(podeVerPrograma(fechado, null, "admin")).toBe(true);
expect(podeGerarLinks(aberto, ativo, false)).toBe(true);
expect(podeGerarLinks(fechado, ativo, false)).toBe(false);
expect(podeGerarLinks(aberto, { ...ativo, termosVersao: 0 }, false)).toBe(false);
expect(podeGerarLinks(aberto, ativo, true)).toBe(false);
expect(podeGerarLinks(aberto, { ...ativo, ativo: false }, false)).toBe(false);
// lerEstadoPrograma com rpc falsa aberto=true e env sem credenciais → aberto false, credenciais false
// origem.test.ts
expect(origemDe(new Headers({ host: "localhost:3100" }))).toBe("http://localhost:3100");
expect(origemDe(new Headers({ host: "escola.app", "x-forwarded-proto": "https" }))).toBe("https://escola.app");
// Navegacao.test.ts (usePathname mockado)
// sem a prop: nenhum link "Afiliados"; ul com classe grid-cols-5
// com afiliados: link "Afiliados" para /afiliados logo depois de "Loja"; ul com grid-cols-6
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados/estado.test.ts lib/origem.test.ts components/nav/Navegacao.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement, generate the art, wire the layout**

O layout calcula `afiliados = podeVerPrograma(estado, afiliado, papel)` e passa a `Navegacao`. Rodar `node scripts/gerar-arte.mjs`.

- [ ] **Step 4: Run tests and lint**

Run: `npx vitest run && npx tsc --noEmit && npm run lint`
Expected: PASS, sem erros.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados lib/origem.ts lib/origem.test.ts "app/(app)/afiliados" "app/(app)/layout.tsx" "app/(app)/convites/page.tsx" components/nav public/arte scripts/gerar-arte.mjs
git commit -m "feat(afiliados): aba, Termos, Como funciona e item na barra"
```

---

### Task 7: Cadastro formal e Perfil › Afiliado

**Files:**
- Create: `lib/afiliados/acoes.ts`, `components/afiliados/CamposFiscais.tsx`, `components/afiliados/FormCadastro.tsx`, `components/afiliados/FormDadosAfiliado.tsx`, `components/afiliados/AceitarTermos.tsx`, `components/afiliados/SairDoPrograma.tsx`
- Create: `app/(app)/afiliados/cadastro/page.tsx`, `app/(app)/perfil/afiliado/page.tsx`
- Modify: `app/(app)/perfil/page.tsx` (painel "Afiliado" para quem tem cadastro: "Corrigir dados de pagamento ou sair do programa." → `/perfil/afiliado`), `app/(app)/afiliados/termos/page.tsx` (usa `AceitarTermos`)
- Test: `lib/afiliados/validar.test.ts`, `components/afiliados/FormCadastro.test.ts`

**Interfaces:**
- Consumes: `afiliado_entrar`, `afiliado_atualizar_dados`, `afiliado_aceitar_termos`, `afiliado_sair` (Task 2); `cpfValido`, `normalizarChavePix`, `TIPOS_PIX` (Task 1); `VERSAO_TERMOS`, `exigirPrograma` (Task 6).
- Produces:
  - `lib/afiliados/validar.ts`: `validarDadosFiscais(form: FormData): { ok: true; dados: { nome: string; cpf: string; pixTipo: TipoPix; pixChave: string } } | { ok: false; erro: string }`. Mensagens: nome com menos de duas palavras ou fora de 5–120 → "Escreva o nome completo, como no documento."; CPF → "Confira o CPF: os números não batem."; Pix → "Confira a chave Pix para o tipo escolhido.".
  - `type EstadoForm = { erro?: string; ok?: string; campos?: Record<string, string> }` (campos devolvidos para não apagar o que a pessoa digitou).
  - `entrarNoPrograma(_: EstadoForm, form: FormData): Promise<EstadoForm>` — exige as caixas `termos` e `dados` ("Para entrar, aceite os Termos e autorize a guarda dos dados."); erros do banco: `afiliados_fechado` → "O Programa de Afiliados não está recebendo cadastros agora."; `afiliado_nao_autorizado` → "Sua conta não pode entrar no programa agora."; `afiliado_cpf_em_uso` → "Este CPF já está cadastrado em outra conta."; outro → "Não consegui concluir o cadastro agora. Tente de novo em instantes."; sucesso → `redirect("/afiliados")`.
  - `atualizarDadosAfiliado(_: EstadoForm, form: FormData): Promise<EstadoForm>` → `{ ok: "Dados atualizados. Valem para os próximos pagamentos." }`.
  - `aceitarTermos(): Promise<void>` → `afiliado_aceitar_termos(VERSAO_TERMOS)` e `redirect("/afiliados")`.
  - `sairDoPrograma(): Promise<void>` → `redirect("/perfil")`.

Tela "Cadastro de afiliado" (sóbria, sem ilustração, sem maiúsculas espaçadas): cartão claro (`bg-pergaminho text-noite`, letra do corpo, sem `font-titulo`), campos Nome completo, CPF (`inputMode="numeric"`), Tipo da chave Pix (select) e Chave Pix com a ajuda "A chave precisa estar no seu nome."; caixas "Li e aceito os [Termos do Programa de Afiliados]." e "Autorizo a Escola a guardar meu nome completo, CPF e chave Pix para pagar comissões e cumprir obrigações fiscais."; botão "Concluir cadastro"; rodapé: "Só a administração da Escola vê estes dados. Você pode corrigi-los em Perfil › Afiliado e sair do programa quando quiser." A página só abre com o programa aberto e sem cadastro ativo (senão `redirect("/afiliados")`); quem volta encontra os dados anteriores preenchidos.

Perfil › Afiliado: o mesmo cartão com `FormDadosAfiliado` preenchido e o CPF completo (é o próprio dono); botão "Sair do programa" com confirmação em dois passos e o texto "Ao sair, seus links passam a levar ao link normal da Escola. Vendas feitas antes continuam sendo acompanhadas e o saldo liberado entra no próximo pagamento, mesmo abaixo do mínimo."

- [ ] **Step 1: Write the failing tests**

```ts
// validar.test.ts
const f = (o: Record<string, string>) => { const d = new FormData(); for (const [k, v] of Object.entries(o)) d.set(k, v); return d; };
const bom = { nome: "Ana Maria Souza", cpf: "529.982.247-25", pix_tipo: "email", pix_chave: "ana@exemplo.com" };
expect(validarDadosFiscais(f(bom))).toEqual({ ok: true, dados: { nome: "Ana Maria Souza", cpf: "52998224725", pixTipo: "email", pixChave: "ana@exemplo.com" } });
expect(validarDadosFiscais(f({ ...bom, nome: "Ana" }))).toEqual({ ok: false, erro: "Escreva o nome completo, como no documento." });
expect(validarDadosFiscais(f({ ...bom, cpf: "52998224726" }))).toEqual({ ok: false, erro: "Confira o CPF: os números não batem." });
expect(validarDadosFiscais(f({ ...bom, pix_tipo: "telefone" }))).toEqual({ ok: false, erro: "Confira a chave Pix para o tipo escolhido." });
// FormCadastro.test.ts (createRoot + act): mostra os 4 campos e as 2 caixas obrigatórias (required);
// o link dos Termos aponta para /afiliados/termos; a ajuda "A chave precisa estar no seu nome." aparece;
// com estado { erro, campos } o erro aparece em role="alert" e os campos voltam preenchidos.
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados/validar.test.ts components/afiliados`
Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados components/afiliados "app/(app)/afiliados" "app/(app)/perfil"
git commit -m "feat(afiliados): cadastro formal, Perfil › Afiliado, aceite dos Termos e saída"
```

---

### Task 8: Produtos com links e Meus resultados

**Files:**
- Create: `lib/afiliados/links.ts`, `components/afiliados/BotoesLink.tsx`, `components/afiliados/Resultados.tsx`
- Create: `app/(app)/afiliados/produtos/page.tsx`, `app/(app)/afiliados/resultados/page.tsx`
- Test: `components/afiliados/BotoesLink.test.ts`, `components/afiliados/Resultados.test.ts`

**Interfaces:**
- Consumes: `afiliado_link`, `afiliado_link_salvar`, `meus_cliques`, `meu_saldo`, tabelas de vendas/ajustes/pagamentos (RLS do dono); `criarClienteShopee`, `credenciaisShopee`, `resolverUrlProduto`; `podeGerarLinks`, `origemDe`; `produtosPublicados` de `lib/loja/consultas`.
- Produces:
  - `gerarLinkAfiliado(produtoId: string): Promise<{ url: string } | { erro: string }>` ("use server") — confere `podeGerarLinks`; chama `afiliado_link`; se `link_curto` é nulo: origem = `resolverUrlProduto(produto.link) ?? produto.link`, `gerarLinkCurto(origem, [codigo, ref])`, `afiliado_link_salvar`; devolve `${origemDe(headers)}/a/${codigo}/${ref}`. Qualquer falha da Shopee ou do banco → `{ erro: "Não foi possível gerar o link agora. Tente de novo em instantes." }`; sem permissão → `{ erro: "Seu cadastro não pode gerar links agora." }`.
  - `BotoesLink({ produtoId, nome }: { produtoId: string; nome: string })` — "Copiar link" (área de transferência, com o mesmo plano B manual de `MeusConvites`) e "Compartilhar" (só quando `navigator.share` existe; texto "{nome} — recomendado por um membro da Escola de Anúbis."). Gera o link no primeiro clique e guarda no estado.
  - `estadoExibido(v: { estado: string; pagamento_id: string | null }): "A confirmar" | "Liberada" | "Cancelada" | "Paga"` — cancelada vence; depois pago; depois liberada.
  - `Resultados(props: { saldo: { liberado: number; aConfirmar: number }; cliques: { produto: string; cliques: number }[]; vendas: { id: string; compraEm: string; item: string; produtoDoLink: string | null; itemDoLink: boolean; valor: number; estado: string; pagamentoId: string | null }[]; ajustes: { id: string; criadoEm: string; motivo: string; valor: number }[]; pagamentos: { id: string; pagoEm: string; valor: number }[] })` — seções Saldo, Cliques por produto, Vendas, Descontos e correções, Pagamentos recebidos; listas vazias com frase curta ("Nenhuma venda ainda.").

Página Produtos: produtos publicados da Loja com foto, nome e `BotoesLink`; quem não pode gerar links vê, no lugar dos botões, o motivo e o caminho (não afiliado → "Torne-se afiliado para gerar seus links." com link ao cadastro; Termos antigos → link aos Termos; fechado/suspenso → "A geração de links está parada no momento.").

- [ ] **Step 1: Write the failing tests**

```ts
// Resultados.test.ts
expect(estadoExibido({ estado: "liberada", pagamento_id: "p1" })).toBe("Paga");
expect(estadoExibido({ estado: "cancelada", pagamento_id: "p1" })).toBe("Cancelada");
expect(estadoExibido({ estado: "a_confirmar", pagamento_id: null })).toBe("A confirmar");
// render: venda de outro item mostra "pelo link de Incenso Nirvana"; venda do próprio item não mostra "pelo link de";
// valores com formatarReais; ajuste −20000 aparece como "-R$ 200,00" com o motivo; saldo liberado e a confirmar visíveis;
// sem vendas → "Nenhuma venda ainda."
// BotoesLink.test.ts (gerarLinkAfiliado mockado)
// clique em "Copiar link" chama a ação uma vez e escreve a url na área de transferência; segundo clique não chama a ação de novo;
// ação devolve { erro } → a mensagem aparece em role="alert";
// sem navigator.share → botão "Compartilhar" não aparece.
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run components/afiliados`
Expected: FAIL.

- [ ] **Step 3: Implement**

`itemDoLink` = `item_id` da venda igual ao `legado_id` do produto do link.

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados components/afiliados "app/(app)/afiliados"
git commit -m "feat(afiliados): links por produto e Meus resultados"
```

---

### Task 9: Página pública do link e contagem de cliques

**Files:**
- Create: `lib/afiliados/publico.ts`, `lib/afiliados/cliques.ts`, `app/a/[codigo]/[ref]/page.tsx`
- Modify: `lib/rotasPublicas.ts`, `lib/rotasPublicas.test.ts`
- Test: `lib/afiliados/cliques.test.ts`, `lib/afiliados/publico.test.ts`

**Interfaces:**
- Consumes: tabelas e `afiliado_creditavel` (Task 2) pelo `criarClienteAdmin()`; `botaoPadrao` de `lib/loja/produto`; `dataEmSaoPaulo`.
- Produces:
  - `ehRoboDePrevia(ua: string | null): boolean` — vazio → true; regex `/bot|crawler|spider|preview|facebookexternalhit|facebot|whatsapp|telegram|slack|discord|linkedin|pinterest|skypeuri|embedly|iframely|vkshare|headless/i`.
  - `resumoVisitante(ip: string, ua: string, dia: string, chave: string): string` — HMAC-SHA256 hex de `${dia}|${ip}|${ua}` com `chave` = `SUPABASE_SERVICE_ROLE_KEY` (nenhum segredo novo; sem a chave o resumo não volta ao IP).
  - `registrarClique(linkId: string, h: Headers): Promise<void>` — ignora robôs; IP = primeiro de `x-forwarded-for`, senão `x-real-ip`, senão `""`; dia em São Paulo `aaaa-mm-dd`; `upsert` com `ignoreDuplicates`; erros só vão para o log.
  - `destinoDoLink(d: { produtoLink: string; linkCurto: string | null; creditavel: boolean }): string` — `linkCurto` só se `creditavel` e presente; senão `produtoLink`.
  - `carregarLinkPublico(codigo: string, ref: string): Promise<{ linkId: string; produto: { nome: string; descricao: string; imagem: string | null; botao: string } | null; destino: string | null } | null>` — envolto em `cache()` do React; `null` se o `ref` não existe ou não é do `codigo`; `produto: null` se o produto foi apagado ou despublicado.
  - `rotaPublica` aceita `caminho.startsWith("/a/")`.

Página `/a/[codigo]/[ref]` (fora do grupo `(app)`): formato inválido ou link inexistente → `notFound()`. Mostra logo e "Escola de Anúbis"; com produto: foto (`<img>`, como a Loja), nome, descrição, botão com `botao` para `destino` (`rel="nofollow sponsored noopener"`), "Recomendado por um membro da Escola de Anúbis." e "Escola fechada, por convite."; sem produto: "Este produto não está mais disponível". Nunca codinome. `generateMetadata`: título "{produto} · Escola de Anúbis", descrição do produto, `openGraph` com `siteName: "Escola de Anúbis"`, imagem do produto e `type: "website"`, `twitter.card: "summary_large_image"`, `robots: { index: false, follow: false }`. Clique: `after(() => registrarClique(linkId, h))` só quando há produto.

- [ ] **Step 1: Write the failing tests**

```ts
// cliques.test.ts
expect(ehRoboDePrevia("WhatsApp/2.23.20.0 A")).toBe(true);
expect(ehRoboDePrevia("facebookexternalhit/1.1")).toBe(true);
expect(ehRoboDePrevia("TelegramBot (like TwitterBot)")).toBe(true);
expect(ehRoboDePrevia(null)).toBe(true);
expect(ehRoboDePrevia("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 300.0")).toBe(false);
expect(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k")).toMatch(/^[0-9a-f]{64}$/);
expect(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k")).toBe(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k"));
expect(resumoVisitante("1.2.3.4", "UA", "2026-12-09", "k")).not.toBe(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k"));
expect(resumoVisitante("1.2.3.4", "UA", "2026-12-08", "k")).not.toContain("1.2.3.4");
// publico.test.ts
expect(destinoDoLink({ produtoLink: "https://s.shopee.com.br/escola", linkCurto: "https://s.shopee.com.br/membro", creditavel: true })).toBe("https://s.shopee.com.br/membro");
expect(destinoDoLink({ produtoLink: "https://s.shopee.com.br/escola", linkCurto: "https://s.shopee.com.br/membro", creditavel: false })).toBe("https://s.shopee.com.br/escola");
expect(destinoDoLink({ produtoLink: "https://s.shopee.com.br/escola", linkCurto: null, creditavel: true })).toBe("https://s.shopee.com.br/escola");
// rotasPublicas.test.ts
expect(rotaPublica("/a/ABCDEFGH/JKLMNPQR")).toBe(true);
expect(rotaPublica("/afiliados")).toBe(false);
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/afiliados lib/rotasPublicas.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados lib/rotasPublicas.ts lib/rotasPublicas.test.ts app/a
git commit -m "feat(afiliados): página pública do link e contagem de cliques"
```

---

### Task 10: Admin — configurações, integração, abertura, afiliados e pagamentos

**Files:**
- Create: `lib/afiliados/admin.ts`, `components/admin/ConfigAfiliados.tsx`, `components/admin/IntegracaoShopee.tsx`, `components/admin/PagamentosAfiliados.tsx`
- Create: `app/(admin)/admin/afiliados/page.tsx`, `app/(admin)/admin/afiliados/pagamentos/page.tsx`
- Modify: `components/admin/NavAdmin.tsx` (item "Afiliados" depois de "Loja")
- Test: `components/admin/PagamentosAfiliados.test.ts`, `lib/afiliados/admin.test.ts`

**Interfaces:**
- Consumes: `afiliados_config_salvar`, `afiliados_abrir`, `afiliados_resumo`, `afiliados_a_pagar`, `afiliados_marcar_pago`, `afiliados_registrar_conexao`, `afiliados_buscas` (Task 3); `criarClienteShopee`, `credenciaisShopee`, `resolverUrlProduto`; `mascararCpf`, `formatarCpf`, `formatarReais`, `reaisParaCentavos`; `EstadoForm` (Task 7).
- Produces ("use server", todas começam com `exigirAdmin()`):
  - `salvarConfigAfiliados(_: EstadoForm, form: FormData): Promise<EstadoForm>` — porcentagem inteira 1–100 e mínimo em reais; mensagens "Porcentagem entre 1 e 100." e "Mínimo inválido."; sucesso → `{ ok: "Configurações salvas. Valem para vendas novas." }`.
  - `testarConexao(): Promise<{ ok: string } | { erro: string }>` — sem credenciais → "As credenciais da Shopee não estão na Vercel."; sem produto publicado → "Publique ao menos um produto na Loja para testar."; gera link curto do primeiro produto publicado com `subIds: ["ESCOLATESTE"]`; sucesso → `afiliados_registrar_conexao()` pelo cliente de serviço e `{ ok: "Conexão funcionando: a Shopee gerou um link de teste." }`; falha → `{ erro: "A Shopee recusou: {mensagem}" }`.
  - `alternarPrograma(abrir: boolean): Promise<{ erro?: string }>` — abrir exige credenciais; `afiliados_sem_conexao` → "Teste a conexão antes de abrir o programa.".
  - `marcarComoPago(afiliadoId: string, valorCentavos: number): Promise<{ erro?: string }>` — `afiliados_valor_mudou` → "O saldo mudou desde que a lista foi aberta. Recarregue a página e confira o valor.".
  - `PagamentosAfiliados({ linhas })` — por pessoa: nome completo, CPF mascarado com botão "mostrar"/"esconder", tipo e chave Pix, valor, motivo ("saiu do programa" / "conta apagada", quando houver) e "Marcar como pago" com confirmação "Confirmar o pagamento de {valor} para {nome}?" antes de chamar a ação.

Página Afiliados: Configurações; Integração (credenciais presentes ou ausentes, última conexão testada, botão "Testar conexão", últimas 10 buscas com início, fim, conversões, itens e erro); Programa (estado e botão "Abrir o programa" — desabilitado sem credenciais ou sem conexão testada, com a razão escrita — ou "Fechar o programa"); Afiliados (tabela de `afiliados_resumo`); link para Pagamentos. Página Pagamentos: `afiliados_a_pagar` e a frase "Pague pelo banco e depois marque como pago. O membro recebe um aviso no app."

- [ ] **Step 1: Write the failing tests**

```ts
// PagamentosAfiliados.test.ts
// CPF aparece como "***.982.247-**"; clicar "mostrar" troca para "529.982.247-25" só naquela linha;
// "Marcar como pago" mostra "Confirmar o pagamento de R$ 60,00 para Ana Maria Souza?" e só chama a ação ao confirmar;
// ação devolve { erro } → mensagem em role="alert"; lista vazia → "Ninguém para pagar agora."
// admin.test.ts (exigirAdmin, rpc e shopee mockados)
// testarConexao sem credenciais → { erro: "As credenciais da Shopee não estão na Vercel." }
// testarConexao com shopee ok → afiliados_registrar_conexao chamado; com ErroShopee("x") → { erro: "A Shopee recusou: x" } e registrar não chamado
// salvarConfigAfiliados com porcentagem "0" → { erro: "Porcentagem entre 1 e 100." }; com "40" e "20,00" → rpc com (40, 2000)
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run components/admin lib/afiliados/admin.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/afiliados components/admin "app/(admin)/admin/afiliados"
git commit -m "feat(admin): seção Afiliados com integração, abertura e pagamentos"
```

---

### Task 11: Apagar conta e exportar dados

**Files:**
- Modify: `components/perfil/ApagarConta.tsx` (prop `afiliado?: boolean`), `app/(app)/perfil/page.tsx`, `lib/perfil/exportar.ts`, `app/api/perfil/exportar/route.ts`
- Test: `lib/perfil/exportar.test.ts` (existente ou novo), `components/perfil/ApagarConta.test.ts`

**Interfaces:**
- Consumes: tabelas da Task 2–3 pela RLS do dono.
- Produces:
  - `DadosExportacao` ganha `afiliado: { cadastro: Linha | null; links: Linha[]; vendas: Linha[]; ajustes: Linha[]; pagamentos: Linha[] }`; `montarExportacao` devolve `afiliados` com o cadastro só se `cadastro.user_id === uid` e as listas filtradas por `afiliado_id === cadastro.id` (sem cadastro → listas vazias).
  - `ApagarConta` com `afiliado` mostra, antes do campo de confirmação: "Você participa do Programa de Afiliados. Ao apagar a conta, seu nome completo, CPF, chave Pix e o histórico de vendas ficam guardados por 5 anos depois do último pagamento, por obrigação fiscal. O saldo liberado será pago na chave Pix cadastrada, mesmo abaixo do mínimo."

- [ ] **Step 1: Write the failing tests**

```ts
// exportar: cadastro de outro uid → afiliados.cadastro null e listas vazias; do próprio → cadastro e só as linhas com o afiliado_id dele
// ApagarConta: com afiliado → o aviso aparece; sem → não aparece
```

- [ ] **Step 2: Run to see them fail**

Run: `npx vitest run lib/perfil components/perfil`
Expected: FAIL.

- [ ] **Step 3: Implement**

- [ ] **Step 4: Run to see them pass**

Run: `npx vitest run && npx tsc --noEmit`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/perfil components/perfil "app/(app)/perfil/page.tsx" app/api/perfil
git commit -m "feat(afiliados): aviso ao apagar a conta e dados na exportação"
```

---

### Task 12: Verificação no navegador, de ponta a ponta

**Files:**
- Create (fora do repositório): Shopee falsa em `/private/tmp/claude-501/s/183161535525/scratchpad/shopee-falsa.mjs` — servidor HTTP local que responde `generateShortLink` com `https://s.shopee.com.br/TESTE<n>` e `conversionReport` com uma conversão cujo `utmContent` é o `codigo-ref` informado na linha de comando.

Sem mudança de código esperada; o que a verificação achar vira correção com teste, no padrão TDD, antes do commit.

- [ ] **Step 1: Subir o ambiente**

`.env.local` (local, não versionado) com `SHOPEE_APP_ID`/`SHOPEE_SECRET` de teste e `SHOPEE_API_URL=http://127.0.0.1:<porta>`; Shopee falsa de pé; reiniciar o servidor `escola-dev`.

- [ ] **Step 2: Admin** (conta local de admin temporária, revertida no fim)

Testar conexão → mensagem de sucesso; abrir o programa; salvar 50% e R$ 50.

- [ ] **Step 3: Membro** (`teste.ritual`)

Aba aparece na barra; em 320 px, `scrollWidth <= clientWidth` em cada item da barra (via `javascript_tool`) e screenshot; cadastro com CPF inválido mostra o erro, com dados válidos entra; Produtos → "Copiar link" devolve `/a/<codigo>/<ref>`.

- [ ] **Step 4: Página pública** (aba anônima)

Abre sem login, sem codinome, com "Recomendado por um membro da Escola de Anúbis." e "Escola fechada, por convite."; botão leva ao link curto falso; recarregar no mesmo dia não soma clique; `curl -A "WhatsApp/2.23"` não soma clique; `curl` sem `-A` devolve as metatags `og:image` e `og:site_name`.

- [ ] **Step 5: Busca e pagamento**

Rodar `sincronizarVendas` contra a Shopee falsa (script no scratchpad que importa `sincronizarVendas`, `bancoSupabase` e `criarClienteShopee`, empacotado com esbuild como o job e rodado com `node`, apontando para o Supabase local) com pedido `COMPLETED` → Meus resultados mostra a venda liberada; admin → Pagamentos lista com CPF mascarado; "Marcar como pago" → membro recebe o aviso e a venda aparece como "Paga". Fechar o programa → aba continua para o afiliado, página pública leva ao link normal da Escola.

- [ ] **Step 6: Limpar e rodar tudo**

Reverter admin temporário, fechar o programa local, parar a Shopee falsa, tirar `SHOPEE_API_URL` do `.env.local`.

Run: `npx vitest run && npx tsc --noEmit && npm run lint && npx supabase test db && npm run build`
Expected: tudo passa.

- [ ] **Step 7: Commit (só se a verificação gerou correções)**

```bash
git add -A -- . ':!.claude'
git commit -m "fix(afiliados): correções da verificação no navegador"
```
