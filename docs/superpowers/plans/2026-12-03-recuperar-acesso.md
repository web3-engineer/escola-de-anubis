# Recuperar o acesso — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Membro que esquece senha ou codinome volta sozinho (frase de recuperação ou digital) ou pede ajuda a um admin, sem e-mail nem telefone.

**Architecture:** Três tabelas novas só do service role (frases por hash, tentativas por IP com uma RPC atômica de limite, pedidos ao admin legíveis por admins). Ações de servidor em `lib/rito/recuperar.ts` usam o cliente admin para conferir hash e trocar senha, e o cliente de servidor para abrir a sessão. Digital usa a API de passkeys do próprio Supabase Auth no navegador, escondida atrás de `NEXT_PUBLIC_PASSKEY=1`.

**Tech Stack:** Next.js 16.4 App Router (ler `node_modules/next/dist/docs/` antes de escrever código Next), React 19, Supabase (`@supabase/supabase-js`, auth-js 2.119), pgTAP, Vitest + jsdom, zod, `@scure/bip39` (só a lista de palavras).

**Spec:** `docs/superpowers/specs/2026-12-03-recuperar-acesso-design.md`

## Global Constraints

- Textos em português, no tom da Escola; na interface é "digital", nunca "passkey"/"WebAuthn".
- A frase nunca é gravada em claro (banco, cookie, URL, log). Banco guarda `sha256(normalizarFrase(frase))` em hex.
- Frase: 6 palavras da lista portuguesa do BIP-39 (`@scure/bip39/wordlists/portuguese`), sorteio sem viés com `crypto.getRandomValues`.
- Limites: frase 5 por IP por hora e 1.000 no total por hora; pedido 3 por IP por dia e 50 no total por dia. Tentativas com mais de 1 dia são apagadas na própria checagem.
- IP: primeiro valor de `x-forwarded-for`, senão `x-real-ip`, senão `"sem-ip"`; guardado como sha256 hex.
- Resposta a frase errada é sempre a mesma ("Essa frase não abre nenhuma conta.") e não revela se existe.
- Conta suspensa não é barrada na recuperação (mesma regra do login hoje).
- Depois de recuperar pela frase: troca a senha, gera frase nova (a antiga deixa de valer), entra, encerra as outras sessões (`signOut({ scope: "others" })`), mostra codinome e a frase nova uma vez.
- Pedido: contato obrigatório (1–120), codinome opcional (normalizado), mensagem opcional (até 500). "Resolvido" apaga contato e mensagem. Pedidos não resolvidos com mais de 30 dias são apagados.
- Tipos de aviso novos: `conta` (aviso único "gere sua frase", só rito completo e não suspensos) e `recuperacao` (um por admin não suspenso por dia; conflito ignorado). Nenhum dos dois entra em `lib/avisos/ciclo.ts` nem gera push.
- Digital: só aparece com `process.env.NEXT_PUBLIC_PASSKEY === "1"` **e** `typeof window.PublicKeyCredential !== "undefined"`.
- Migração nova; não aplicar em produção (o controlador pede OK ao dono). Não fazer push.
- Ruling do controlador (desvio do spec): em vez de `profiles.frase_em`, a página `/conta` consulta `recuperacao_frases.criada_em` pelo cliente admin — evita mexer no gatilho `proteger_perfil`. E a lista BIP-39 vem de `@scure/bip39` (dependência auditada, MIT) em vez de arquivo vendorizado.

## Review Focus

1. Frase digitada com maiúsculas, acentos, espaços duplos ou quebra de linha (colada de nota) deve abrir a conta igual.
2. Recarregar `/rito/frase` depois de ver a frase não gera outra silenciosamente (a anotada continua valendo).
3. Duas abas/requests de recuperação ao mesmo tempo com a mesma frase: só uma troca a senha; a outra recebe a mensagem de frase errada (a frase já foi trocada).
4. Admin sem sessão ou suspenso não lê nem resolve pedidos (RLS + `exigirAdmin`).
5. Navegador sem suporte a digital, ou cancelar o pedido de digital do sistema, não mostra erro assustador nem trava o formulário de senha.

---

### Task 1: Migração e testes de banco

**Files:**
- Create: `supabase/migrations/20261203030000_recuperacao.sql`
- Create: `supabase/tests/recuperacao.test.sql`

**Interfaces:**
- Produces:
  - `public.recuperacao_frases (user_id uuid pk → profiles on delete cascade, frase_hash text not null unique, criada_em timestamptz not null default now())` — RLS ligado, sem políticas, `revoke all` de anon/authenticated.
  - `public.recuperacao_tentativas (id bigserial pk, chave text not null, tipo text not null check (tipo in ('frase','pedido')), criada_em timestamptz not null default now())` — idem, índice `(tipo, criada_em)` e `(chave, tipo, criada_em)`.
  - `public.recuperacao_pedidos (id uuid pk default gen_random_uuid(), codinome text, contato text, mensagem text, criado_em timestamptz not null default now(), resolvido_em timestamptz, resolvido_por uuid references profiles on delete set null)`, check `(resolvido_em is not null or contato is not null)`, check comprimentos (contato ≤ 120, mensagem ≤ 500, codinome ≤ 24). RLS: select e update só `public.eh_admin()`; sem insert/delete para authenticated.
  - `public.recuperacao_registrar(p_chave text, p_tipo text) returns boolean` — `security definer`, `search_path = ''`, execute só para `service_role` (revoke de public/anon/authenticated). Pega `pg_advisory_xact_lock(hashtext('recuperacao:' || p_tipo))`, apaga tentativas com mais de 1 dia, conta na janela (frase: 1 hora, limites 5/1000; pedido: 1 dia, limites 3/50); se algum limite já foi atingido devolve `false` sem inserir; senão insere e devolve `true`. `p_tipo` fora de `frase|pedido` lança erro.
  - `notificacoes_tipo_check` recriado com `('ritual','ceu','forum','loja','comunicado','balanca','conta','recuperacao')`.
  - Insert do aviso único tipo `conta` (titulo "Guarde uma frase de recuperação", corpo curto explicando que ela devolve o acesso se a senha for esquecida, href `/conta#frase`, `dia = current_date`) para `profiles` com `rito_etapa = 'completo' and not suspenso`, `on conflict do nothing`.

- [ ] **Step 1: Escrever `supabase/tests/recuperacao.test.sql`** (padrão de `supabase/tests/loja.test.sql`: begin, `plan(n)`, usuários M membro, A admin, S admin suspenso). Asserções:
  - membro (`authenticated`) não lê `recuperacao_frases` nem `recuperacao_tentativas` (`throws_ok … '42501'` ou `is_empty`, conforme o revoke).
  - membro não lê nem insere em `recuperacao_pedidos`; admin lê; admin suspenso não lê; admin atualiza `resolvido_em`.
  - `authenticated` não executa `recuperacao_registrar` (`throws_ok … '42501'`).
  - como `service_role`/superuser: 5 chamadas `recuperacao_registrar('ip1','frase')` → `true`, a 6ª → `false`; `('ip2','frase')` → `true`; pedido: 3 `true`, 4ª `false`; tentativa com `criada_em = now() - interval '2 days'` some depois de uma chamada.
  - check: insert em `recuperacao_pedidos` com contato e resolvido_em nulos falha.
  - `notificacoes` aceita tipo `conta` e `recuperacao`; aviso `conta` existe para M e não para S (suspenso) — inserir os perfis antes de reaplicar o insert do aviso não é possível dentro do teste, então confira só que o check aceita os dois tipos.
- [ ] **Step 2: Rodar e ver falhar** — `export PATH=/usr/local/bin:$PATH && supabase test db` (Supabase local precisa estar rodando; `supabase status`). Esperado: falha por tabela inexistente.
- [ ] **Step 3: Escrever a migração** com os objetos acima.
- [ ] **Step 4: Aplicar localmente e rodar** — `supabase migration up` (local) e `supabase test db`. Esperado: todos os testes de banco passam (inclusive os antigos).
- [ ] **Step 5: Commit** — `feat(recuperacao): tabelas, limite de tentativas e avisos`.

### Task 2: Frase e chave de IP (lógica pura)

**Files:**
- Modify: `package.json` (dependência `@scure/bip39`)
- Create: `lib/rito/frase.ts`, `lib/rito/frase.test.ts`
- Create: `lib/rito/ip.ts`, `lib/rito/ip.test.ts`

**Interfaces:**
- Produces (`lib/rito/frase.ts`, sem `server-only`, funciona no Node):
  - `PALAVRAS_FRASE = 6`
  - `gerarFrase(): string` — 6 palavras separadas por espaço simples.
  - `normalizarFrase(bruta: string): string` — minúsculas, remove acentos (NFD + remove marcas), troca qualquer sequência de espaço em branco por um espaço, apara; cada palavra que não está na lista mas cujo prefixo de 4 letras identifica uma única palavra da lista é expandida para ela.
  - `fraseValida(normalizada: string): boolean` — exatamente 6 palavras, todas da lista.
  - `hashFrase(normalizada: string): Promise<string>` — sha256 hex via `crypto.subtle`.
- Produces (`lib/rito/ip.ts`, server-only):
  - `chaveDoPedido(h: Headers): Promise<string>` — sha256 hex do IP conforme Global Constraints.

- [ ] **Step 1: Testes**
  - `gerarFrase()` tem 6 palavras, todas em `wordlist`; 200 frases geradas são distintas.
  - lista: 2048 palavras únicas; prefixos de 4 letras únicos (se este teste falhar, remover a expansão por prefixo e anotar).
  - `normalizarFrase("  Ábaco\nABALO   abater ")` → `"abaco abalo abater"` (use palavras reais da lista; escolha 3 do início dela).
  - expansão por prefixo: a 1ª palavra da lista com mais de 4 letras cortada em 4 letras volta inteira.
  - `fraseValida` falso para 5 palavras, 7 palavras, palavra fora da lista.
  - `hashFrase("a b")` igual ao sha256 hex conhecido de `"a b"`; frases que normalizam igual têm o mesmo hash.
  - `chaveDoPedido`: usa o 1º de `"1.1.1.1, 2.2.2.2"`; cai para `x-real-ip`; cai para `"sem-ip"`; devolve 64 hex.
- [ ] **Step 2: Rodar e ver falhar** — `npx vitest run lib/rito/frase.test.ts lib/rito/ip.test.ts`.
- [ ] **Step 3: `npm i @scure/bip39` e implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** — `feat(recuperacao): frase de 6 palavras e chave de IP`.

### Task 3: Ações de servidor

**Files:**
- Create: `lib/rito/recuperar.ts` (`"use server"`), `lib/rito/recuperar.test.ts`

**Interfaces:**
- Consumes: Task 1 (tabelas, `recuperacao_registrar`), Task 2.
- Produces:
  - `type EstadoRecuperar = { erro?: string; codinome?: string; frase?: string; destino?: string; ok?: boolean }`
  - `recuperarComFrase(_: EstadoRecuperar, form: FormData): Promise<EstadoRecuperar>` — campos `frase`, `senha`, `repetir`. Ordem: `conferirSenha` → normalizar/validar frase (inválida = mensagem padrão, mas conta tentativa) → `recuperacao_registrar(chave,'frase')` (false → "Muitas tentativas. Espere uma hora e tente de novo.") → busca por hash (admin) → troca a frase **antes** da senha com `update … set frase_hash = novo where user_id = X and frase_hash = antigo` e exige 1 linha (Review Focus 3) → `auth.admin.updateUserById(id, { password })` → busca codinome em `profiles` → `criarClienteServidor().auth.signInWithPassword(emailInterno(codinome), senha)` → `signOut({ scope: "others" })` → devolve `{ codinome, frase: nova, destino: await aposLogin(...) }`. Conta sem codinome (antiga, Google) → mensagem padrão.
  - `pedirAjuda(_: EstadoRecuperar, form: FormData): Promise<EstadoRecuperar>` — zod nos campos; limite `'pedido'`; insere com admin; avisa admins não suspensos (`notificacoes` tipo `recuperacao`, título "Pedido de acesso", href `/admin/membros#pedidos`, `dia` = data de hoje em America/Sao_Paulo, upsert ignorando conflito); devolve `{ ok: true }`. Nunca diz se o codinome existe.
  - `gerarFraseInicial(): Promise<{ frase?: string; jaTem?: boolean }>` — exige sessão; se já existe frase para o usuário, `{ jaTem: true }`; senão gera, grava (insert; conflito = `jaTem`) e devolve.
  - `trocarMinhaFrase(senhaAtual: string): Promise<{ frase?: string; erro?: string }>` — exige sessão com codinome; confere a senha com `signInWithPassword` num cliente **admin sem sessão** (não mexe nos cookies); 429 → "Muitas tentativas…"; errada → "A senha atual não confere."; certa → upsert do hash novo e devolve a frase.
- Lógica testável separada em funções puras no mesmo arquivo não é possível com `"use server"` (só exporta async); coloque helpers puros em `lib/rito/recuperarRegras.ts` se precisar e teste lá. Os testes de `recuperar.test.ts` mockam `@/lib/supabase/admin`, `@/lib/supabase/servidor`, `@/lib/sessao`, `next/headers` com `vi.mock` (veja como outros testes de ações no repo mockam, ex.: `grep -rl "vi.mock(\"@/lib/supabase" lib`).

- [ ] **Step 1: Testes** (mínimo): frase certa troca senha, gera frase diferente, devolve codinome; frase errada → mensagem padrão e nenhuma troca; limite atingido → mensagem de espera sem consultar a frase; update condicional sem linha (corrida) → mensagem padrão sem trocar senha; `pedirAjuda` sem contato → erro; com contato → insere e avisa os admins; `gerarFraseInicial` com frase existente → `jaTem`; `trocarMinhaFrase` com senha errada → erro e nenhum upsert.
- [ ] **Step 2: Ver falhar.** `npx vitest run lib/rito/recuperar.test.ts`
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ver passar** + `npx tsc --noEmit`.
- [ ] **Step 5: Commit** — `feat(recuperacao): ações de frase e pedido ao admin`.

### Task 4: Telas do rito (recuperar, frase inicial, link na entrada)

**Files:**
- Create: `app/rito/recuperar/page.tsx`, `components/rito/Recuperar.tsx` (client: abas "Tenho a frase" / "Não tenho a frase", `useActionState`)
- Create: `app/rito/frase/page.tsx`, `components/rito/MostrarFrase.tsx` (client: mostra a frase em 6 caixas numeradas, "Copiar", caixa "Anotei em lugar seguro" que libera "Seguir")
- Modify: `app/rito/entrar/page.tsx` (link "Esqueci a senha ou o codinome" → `/rito/recuperar`), `app/rito/acoes.ts` (`criarCredencial` redireciona para `/rito/frase` em vez de `aposLogin`)
- Test: `components/rito/MostrarFrase.test.ts`, `components/rito/Recuperar.test.ts` (padrão de `components/estudos/VideosCanal.test.ts`)

**Interfaces:**
- Consumes: Task 3.
- `/rito/recuperar`: logado → redireciona como `/rito/entrar`. Depois de recuperar com sucesso mostra "Seu codinome é **x**", `MostrarFrase` com a frase nova e "Seguir" → `destino` (`router.replace` + `refresh`). Pedido enviado → "Pedido entregue. Um guardião vai falar com você pelo contato que deixou."
- `/rito/frase`: sem sessão → `/rito/entrar`. Server component chama `gerarFraseInicial()`; `frase` → `MostrarFrase` com "Seguir" para `aposLogin`; `jaTem` → texto "Sua frase já foi gerada. Se não anotou, gere outra em Minha conta." + "Seguir". (A oferta de digital entra na Task 5.)
- [ ] **Step 1: Testes de componente** — `MostrarFrase`: "Seguir" desabilitado até marcar "Anotei"; mostra as 6 palavras numeradas. `Recuperar`: troca de aba mostra os campos certos; campo de contato obrigatório na aba de pedido.
- [ ] **Step 2: Ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Ver passar**, `npx tsc --noEmit`, `npx eslint` nos arquivos.
- [ ] **Step 5: Verificar no navegador local** (servidor dev + Supabase local): criar conta por convite/porta aberta → vê a frase → segue; sair → "Esqueci" → frase (colada com maiúsculas) → senha nova → entra e vê codinome + frase nova; frase antiga não funciona mais; pedido ao admin aparece em `notificacoes` do admin local.
- [ ] **Step 6: Commit** — `feat(recuperacao): telas de recuperar e frase no rito`.

### Task 5: Minha conta e digital

**Files:**
- Create: `components/perfil/FraseRecuperacao.tsx` (client: senha atual → "Gerar frase"/"Gerar outra" → `MostrarFrase` sem "Seguir")
- Create: `components/perfil/Digitais.tsx` (client: lista `supabase.auth.passkey.list()`, "Ativar neste aparelho" `registerPasskey()`, "Remover" `passkey.delete`)
- Create: `components/rito/BotaoDigital.tsx` (client: `signInWithPasskey()` → `depoisDeEntrar()`; cancelamento do usuário não mostra erro; outros erros: "Não consegui entrar com a digital. Use o codinome e a senha.")
- Create: `lib/rito/digital.ts` (`digitalDisponivel(): boolean` conforme Global Constraints), `lib/rito/digital.test.ts`
- Modify: `app/conta/page.tsx` (seções `id="frase"` e "Entrar com digital"; busca `criada_em` da frase pelo cliente admin), `components/rito/FormEntrar.tsx` (botão digital acima; `autoComplete="username webauthn"` no codinome), `app/rito/frase/page.tsx` (oferta "Ativar a digital neste aparelho" com "Agora não"), `supabase/config.toml` (`[auth.passkey] enabled = true`; `[auth.webauthn] rp_display_name = "Escola de Anúbis"`, `rp_id = "localhost"`, `rp_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]`), `.env.example` se existir (`NEXT_PUBLIC_PASSKEY=`).
- [ ] **Step 1: Testes** — `digitalDisponivel` falso sem a variável, falso sem `PublicKeyCredential`, verdadeiro com os dois; `BotaoDigital` não renderiza quando indisponível; `FraseRecuperacao` não chama a ação sem senha.
- [ ] **Step 2: Ver falhar. Step 3: Implementar. Step 4: Ver passar** + tsc + eslint.
- [ ] **Step 5: Verificar no navegador local** — reiniciar Supabase local para pegar o `config.toml` (`supabase stop && supabase start`); com `NEXT_PUBLIC_PASSKEY=1` no `.env.local`: `/conta` mostra as duas seções; gerar frase pede senha; a cerimônia de digital do navegador abre (no Chrome do painel pode não haver autenticador: confirmar ao menos que o pedido chega ao Supabase sem erro de configuração e que cancelar não quebra a tela). Sem a variável: nenhuma menção a digital.
- [ ] **Step 6: Commit** — `feat(recuperacao): frase e digital em Minha conta`.

### Task 6: Pedidos no painel do admin

**Files:**
- Create: `components/admin/PedidosAcesso.tsx` (server ou client simples), `lib/admin/pedidos.ts` (`"use server"`: `resolverPedido(id: string)`)
- Modify: `app/(admin)/admin/membros/page.tsx` (seção `id="pedidos"` no topo, só se houver pedidos não resolvidos; texto do parágrafo atual passa a mencionar a frase e os pedidos)
- Test: `lib/admin/pedidos.test.ts`

**Interfaces:**
- Página (com `exigirAdmin`) apaga pedidos não resolvidos com mais de 30 dias (cliente admin) e lista os não resolvidos (sessão do admin, RLS), mais recentes primeiro: codinome (ou "sem codinome"; "codinome não encontrado" se não bate com `profiles`), contato, mensagem, data, `BotaoNovaSenha` do membro quando o codinome bate, e "Resolvido".
- `resolverPedido(id)`: `exigirAdmin`; `update recuperacao_pedidos set resolvido_em = now(), resolvido_por = admin, contato = null, mensagem = null where id = $1 and resolvido_em is null`; `revalidatePath("/admin/membros")`.
- [ ] **Step 1: Testes** — `resolverPedido` exige admin (mock de `exigirAdmin` lançando) e envia o update com contato/mensagem nulos.
- [ ] **Step 2–4: Ver falhar, implementar, ver passar** + tsc + eslint.
- [ ] **Step 5: Verificar no navegador local** — como admin local, o pedido feito na Task 4 aparece; "Nova senha" funciona; "Resolvido" some com ele e apaga o contato no banco.
- [ ] **Step 6: Commit** — `feat(recuperacao): pedidos de acesso no painel`.
