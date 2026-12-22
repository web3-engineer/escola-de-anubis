# Escola de Anúbis

Escola fechada, por convite, para quem está "despertando": entra com codinome e senha (sem e-mail, sem Google), recebe o mapa astral, pergunta ao Oráculo 3AM, tira a carta do dia no ritual diário, estuda na Biblioteca, conversa no Fórum dos Despertos e, se aprovado, estuda na Alquimia Real. Site com PWA (instala no celular, Selo e Biblioteca abrem sem internet).

- Design: [`docs/superpowers/specs/2026-11-17-escola-de-anubis-design.md`](docs/superpowers/specs/2026-11-17-escola-de-anubis-design.md)
- Plano: [`docs/superpowers/plans/2026-11-17-escola-de-anubis-base.md`](docs/superpowers/plans/2026-11-17-escola-de-anubis-base.md)

## Stack

Next.js 16 (App Router) · Supabase (Postgres + Auth + Storage + Realtime, RLS em tudo) · Claude (`claude-opus-5-5`) pelo `@anthropic-ai/sdk` · cálculo astral próprio em `lib/astro` com `astronomy-engine` (sem Swiss Ephemeris) · Tailwind v4 · service worker escrito à mão em `public/sw.js`.

## Rodar localmente

Precisa de Node 22+ e Docker (o Supabase local roda em containers; em produção não há container).

```bash
npm install
```

```bash
npx supabase start -x studio,imgproxy,edge-runtime,logflare,vector,supavisor,postgres-meta
```

Copie `.env.example` para `.env.local` e preencha com as chaves que o comando mostra:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_ANON_KEY=...        # ANON_KEY do `npx supabase status -o env`
SUPABASE_SERVICE_ROLE_KEY=...            # SERVICE_ROLE_KEY (obrigatória: é ela que cria as credenciais)
ANTHROPIC_API_KEY=...                    # sem ela o Oráculo responde "ainda não foi desperto"
```

```bash
npm run dev -- -p 3100
```

- O convite inicial do seed é `ANUBIS-INICIO`: use-o, escolha codinome e senha, e siga o rito.
- Admin local: `node --env-file=.env.local scripts/criar-admin.mjs <codinome>` (pede a senha).

## Testes

```bash
npm test
```

```bash
npx supabase test db
```

- `npm test`: vitest (motor astral contra fixtures da Swiss Ephemeris, Biblioteca, Oráculo com cliente falso, filtros de link, fotos sem EXIF, exportação LGPD, fichas da Alquimia).
- `npx supabase test db`: pgTAP com as regras de privacidade (RLS) do banco e do ritual diário (uma carta por dia, intervalo de 18 horas, dados de avisos só do dono).

## Conteúdo

Tudo em Markdown versionado, editável sem mexer em código:

| Pasta | O quê |
|---|---|
| `content/astro/` | Leituras fixas do Selo: 12 signos, 12 casas, 12 Nodos Norte, 7 raios, 7 capítulos |
| `content/biblioteca/verbetes/` | 12 verbetes, um por arquivo, com fontes |
| `content/biblioteca/textos/` | Caibalion, Liber AL e Sefer Yetzirah completos, mais os livros das ondas de tradução: original em domínio público + tradução da Escola |
| `public/capas/` | Capas reais de edições antigas em domínio público (webp), uma por livro; o crédito vai em `capa_fonte` no `obra.md`. Livro sem capa real usa a capa desenhada pela Escola |
| `content/alquimia/` | Termo, Sala A (5 fichas) e Sala B (3 fichas) |
| `content/tarot/` | Tarô de Anúbis: 22 Arcanos Maiores (`maiores/`) e o dicionário do céu do ritual diário (`ceu.md`). Rascunho, `revisado: false` |
| `lib/desperto/perguntas.ts` | As 7 perguntas do rito e a pontuação dos capítulos (rascunho) |

## O que falta do dono

1. **Revisar a Sala B da Alquimia.** As 3 fichas (`content/alquimia/b/*.md`) estão com `revisado: false` e a sala mostra "em preparação". Depois de ler riscos e aviso legal, troque para `revisado: true`.
2. **Revisão editorial** das leituras do Selo, dos verbetes (algumas fontes foram citadas de memória: Scholem 1941, Jung 1944, Mead 1906, Recinos 1947) e das 7 perguntas do rito.
3. **Chave da Anthropic** (`ANTHROPIC_API_KEY`) no servidor. O Oráculo usa `claude-opus-5-5` com busca web; o custo estimado aparece no painel do admin.
4. **Produção:** passo a passo em [`docs/DEPLOY.md`](docs/DEPLOY.md) (Supabase cloud, servidor com Docker, sua credencial de admin, teste de fumaça).
5. **Domínio:** `escoladeanubis.com.br`, apontado para o servidor (seção 6 do [`docs/DEPLOY.md`](docs/DEPLOY.md)).
6. **Revisar o Tarô de Anúbis.** As 22 cartas e o dicionário do céu (`content/tarot/`) são rascunho: leia o tom (espelho, tema e prática, nunca previsão) e troque para `revisado: true`.
7. **Arte das 22 cartas.** Até lá a Mesa mostra um placeholder ornamental. Cada imagem final vai em `public/arte/tarot/<slug>.webp` (o slug é o nome do arquivo da carta sem o número, ex.: `a-torre`) e a carta ganha `arte: true`.
8. **Lembretes (push):** gerar o par de chaves (`node scripts/gerar-vapid.mjs`), cadastrar `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` e `VAPID_SUBJECT`. O agendador sobe junto com o site (serviço `agendador` do `docker-compose.yml`): veja a seção 7 de [`docs/DEPLOY.md`](docs/DEPLOY.md).

## Operação

- **Entrada:** convite (uso único) → codinome + senha → rito. Não há e-mail: quem esquecer a senha pede ao admin, que gera uma provisória em `/admin/membros`; a pessoa troca em "Minha conta". O codinome é privado (só a pessoa e o admin veem). Design: [`docs/superpowers/specs/2026-11-18-login-codinome-design.md`](docs/superpowers/specs/2026-11-18-login-codinome-design.md).
- **Admin** (`/admin`): credencial criada por `scripts/criar-admin.mjs`; convites (uso único, com validade), membros (senha nova), candidaturas da Alquimia, fila de denúncias (ocultar, remover, suspender) e custo do Oráculo.
- **Desligar o service worker** em emergência: crie `app/sw-desligar/route.ts` respondendo 200 e publique. Em até 10 minutos de uso, cada aparelho limpa os caches e desregistra o SW. Depois de alguns dias, apague o arquivo.
- **Limite do Oráculo:** linha `oraculo_limite_diario` na tabela `config` (padrão 20). A cota é reservada no banco antes de chamar o Claude; apagar mensagens não devolve vaga.
- **Logo, ícones do PWA e ilustrações:** `node scripts/gerar-arte.mjs` (recorta de `docs/design/mockups/`).
