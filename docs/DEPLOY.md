# Deploy da Escola de Anúbis

Produção = **Vercel** (o site) + **Supabase cloud** (banco, login, fotos, tempo real). Nenhum container.
As funções da Vercel ficam em São Paulo (`gru1`, no `vercel.json`), ao lado do banco (`sa-east-1`).

Marcado com **[você]**: precisa da sua conta, senha ou cartão. O resto o Claude pode rodar.

## 0. Antes de começar

- **[você]** Chave da Anthropic: console.anthropic.com → API Keys. Cobra por uso; o limite diário por membro (padrão 20 perguntas) segura o custo.
- **[você]** Decidir onde o código fica. Recomendado: repositório **privado** no GitHub, ligado à Vercel (cada `git push` publica).

## 1. Supabase

1. **[você]** supabase.com → New project. Região **South America (São Paulo)**. Gere a senha do banco e guarde num gerenciador de senhas.
   - Plano Free pausa o projeto depois de 7 dias sem acesso. O Pro (US$ 25/mês) não pausa.
2. **[você]** No terminal, entrar na conta (abre o navegador):
   ```bash
   npx supabase login
   ```
3. Ligar este repositório ao projeto e aplicar as migrações (o `<ref>` está na URL do painel):
   ```bash
   npx supabase link --project-ref <ref>
   ```
   ```bash
   npx supabase db push
   ```
   Isso cria tabelas, regras de privacidade (RLS), o bucket privado `fotos` e o tempo real do Fórum. O `seed.sql` **não** vai para produção: não existe convite padrão; o primeiro acesso é a sua credencial de admin (passo 4).
4. Auth da nuvem: endereço do site e **cadastro público desligado** (só o servidor cria contas, a partir de um convite). Numa pasta de trabalho com um `supabase/config.toml` só com isto:
   ```toml
   project_id = "escola-de-anubis"

   [auth]
   site_url = "https://<endereço>"
   additional_redirect_urls = ["https://<endereço>/**"]
   enable_signup = false
   ```
   ```bash
   npx supabase config push --workdir <pasta> --project-ref <ref> --yes
   ```
   O `config push` só mexe no que está declarado. Não há e-mail, SMTP nem Google: a Escola entra por codinome + senha.

## 2. Vercel

1. Criar o projeto. Pelo GitHub (Import Project) ou pelo terminal, na pasta do app:
   ```bash
   vercel link
   ```
2. Variáveis de ambiente (Production), valores em Supabase → Project Settings → API:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave `anon` (pública) |
   | `SUPABASE_SERVICE_ROLE_KEY` | chave `service_role` (**secreta**; é ela que cria as credenciais) |
   | `ANTHROPIC_API_KEY` | a chave do passo 0 |
   | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | chave pública do push (lembretes do ritual) |
   | `VAPID_PRIVATE_KEY` | chave privada do push (**secreta**) |
   | `VAPID_SUBJECT` | `mailto:` com um contato seu |
   | `CRON_SECRET` | segredo do agendador de lembretes (qualquer texto longo e aleatório) |

   O par VAPID se gera uma vez: `node scripts/gerar-vapid.mjs` (copie as duas chaves para a Vercel; **não** gere de novo depois, senão as inscrições de push existentes deixam de valer). O agendador que usa o `CRON_SECRET` está descrito no fim deste arquivo.

3. Publicar:
   ```bash
   vercel deploy --prod
   ```
- O plano Hobby da Vercel é para uso não comercial. Se a Escola cobrar mensalidade, use o Pro (US$ 20/mês).

## 3. Sua credencial de admin **[você]**

Uma vez, no terminal, na pasta do app (a senha é pedida e não aparece):
```bash
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service_role> node scripts/criar-admin.mjs <codinome>
```
Rodar de novo com o mesmo codinome troca a senha.

**Porta aberta (alternativa):** com `PORTA_ABERTA=1` na Vercel (e um deploy), o convite fica opcional: os primeiros entram sem código, escolhem codinome e senha, e depois você promove quem quiser a admin no banco:
```sql
update public.profiles set papel = 'admin' where codinome in ('fulano', 'ciclana');
```
Para fechar: `vercel env rm PORTA_ABERTA production --yes` e publicar de novo; o convite volta a ser obrigatório.

## 4. Primeiro acesso

1. Abra o site → "Já sou da Escola — entrar" → codinome e senha. Você pula o convite.
2. Faça o rito (nascimento + perguntas) para ganhar o seu Selo.
3. `/admin` → Convites: gere os convites dos primeiros membros. Cada pessoa usa o convite uma vez e escolhe codinome e senha.
4. Quem esquecer a senha: `/admin` → Membros → "Nova senha", e passe a provisória para a pessoa (ela troca em "Minha conta").

## 5. Teste de fumaça (depois de cada deploy importante)

- [ ] Página inicial abre; `/manifest.webmanifest` responde.
- [ ] Convite novo → codinome + senha → rito completo → Selo aparece.
- [ ] Sair e entrar de novo com codinome e senha; senha errada mostra "não conferem".
- [ ] Oráculo responde e mostra "restam N hoje"; o painel do admin mostra o custo.
- [ ] Fórum: relato com foto aparece em outra janela sem recarregar.
- [ ] Celular: "Adicionar à tela inicial"; com o modo avião, o Selo abre.
- [ ] Ritual: em `/ritual`, cortar o baralho, a carta vira e a leitura aparece; recarregar mostra a mesma carta; o diário e o códice listam a carta.
- [ ] Lembretes: ligar o lembrete depois do ritual; `curl -i https://<seu-dominio>/api/cron/notificacoes` responde 401 e, com `-H "Authorization: Bearer <CRON_SECRET>"`, responde `{"avisos":N,"pushes":M}`. No iPhone, o push só chega com a Escola instalada na tela inicial.

## 6. Domínio próprio

- **[você]** Comprar o domínio. Vercel → Project → Domains → adicionar, seguindo os registros DNS que ela pede.
- Trocar o endereço no passo 1.4 e rodar o `config push` de novo.

## 7. Agendador dos lembretes do ritual **[você]**

O lembrete chega no horário que cada pessoa escolheu, então algo precisa chamar `GET /api/cron/notificacoes` **a cada 15 minutos**, com o cabeçalho `Authorization: Bearer <CRON_SECRET>` (a rota devolve 401 sem ele). Escolha uma opção:

**Opção 1: Vercel Cron.** Em `vercel.json`:
```json
"crons": [{ "path": "/api/cron/notificacoes", "schedule": "*/15 * * * *" }]
```
A Vercel envia sozinha o `Authorization: Bearer <CRON_SECRET>` quando a variável existe no projeto. Atenção: no plano Hobby o cron só roda uma vez por dia, o que não serve para horário individual; para rodar a cada 15 minutos é preciso o plano Pro (confira a página de planos atual antes de decidir).

**Opção 2: `pg_cron` + `pg_net` no Supabase** (não depende do plano da Vercel). Ative as extensões em Database → Extensions e agende:
```sql
select cron.schedule('lembretes-ritual', '*/15 * * * *', $$
  select net.http_get(
    url := 'https://<seu-dominio>/api/cron/notificacoes',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
  )
$$);
```
O segredo fica visível para quem administra o banco; use um valor só para isso e troque-o se precisar.

Sem agendador, o ritual e a caixa de avisos funcionam, mas ninguém recebe lembrete.

## Voltar atrás

- **Site:** Vercel → Deployments → no deploy anterior, "Promote to Production".
- **Service worker com problema:** ver "Desligar o service worker" no README.
- **Banco:** as migrações só somam. Backup diário vem no plano Pro; no Free, exporte com `npx supabase db dump -f backup.sql` antes de mudanças grandes.
