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
   Isso cria tabelas, regras de privacidade (RLS), o bucket privado `fotos` e o tempo real do Fórum. O `seed.sql` **não** vai para produção: não existe convite padrão; o primeiro acesso é pelo `ADMIN_EMAILS`.
4. **[você]** Token pessoal: supabase.com/dashboard/account/tokens → Generate new token. Depois, configurar o Auth (endereço do site, redirects e o modelo de e-mail do link mágico):
   ```bash
   SUPABASE_ACCESS_TOKEN=<token> SUPABASE_PROJECT_REF=<ref> SITE_URL=https://<endereço> node scripts/supabase-producao.mjs
   ```
   Para ver o que seria enviado, sem mandar nada: `SITE_URL=https://<endereço> node scripts/supabase-producao.mjs --ver`.
   Se ainda não houver endereço final, use o `*.vercel.app` do passo 3 e rode de novo quando trocar de domínio.
   - **No plano Free, o Supabase recusa trocar o modelo de e-mail enquanto o e-mail for o embutido.** Até ligar o SMTP (passo 2), o link mágico usa o modelo padrão do Supabase: funciona, mas só quando o e-mail é aberto no mesmo navegador que pediu o link. Depois do SMTP, rode o script de novo para gravar o modelo da Escola.

## 2. E-mail do link mágico (obrigatório para convidar gente)

O e-mail embutido do Supabase **só entrega para membros da sua equipe no Supabase** e tem limite de poucos envios por hora. Serve para você testar, não para membros.

- **[você]** Com um domínio: criar conta no Resend, verificar o domínio, gerar a chave SMTP.
- Supabase → Authentication → SMTP Settings: host `smtp.resend.com`, porta 465, usuário `resend`, senha = chave do Resend, remetente `escola@<domínio>`.
- Enquanto isso não estiver pronto, o login com Google (passo 4) funciona sem e-mail.

## 3. Vercel

1. Criar o projeto. Pelo GitHub (Import Project) ou pelo terminal, na pasta do app:
   ```bash
   vercel link
   ```
2. Variáveis de ambiente (Production), valores em Supabase → Project Settings → API:

   | Variável | Valor |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave `anon` (pública) |
   | `SUPABASE_SERVICE_ROLE_KEY` | chave `service_role` (**secreta**) |
   | `ADMIN_EMAILS` | seu e-mail |
   | `ANTHROPIC_API_KEY` | a chave do passo 0 |

3. Publicar:
   ```bash
   vercel deploy --prod
   ```
- O plano Hobby da Vercel é para uso não comercial. Se a Escola cobrar mensalidade, use o Pro (US$ 20/mês).

## 4. Login com Google (opcional)

1. **[você]** console.cloud.google.com → APIs e serviços → Credenciais → Criar ID do cliente OAuth (Aplicativo da Web).
   - URI de redirecionamento autorizado: `https://<ref>.supabase.co/auth/v1/callback`
   - Tela de consentimento: nome "Escola de Anúbis", e-mail de suporte, domínio.
2. Rodar o script do passo 1.4 de novo, com `GOOGLE_CLIENT_ID=<id> GOOGLE_CLIENT_SECRET=<segredo>` na frente.

## 5. Primeiro acesso

1. Abra o site e entre com o e-mail de `ADMIN_EMAILS`. Você vira admin e pula o convite.
2. Faça o rito (nascimento + perguntas) para ganhar o seu Selo.
3. `/admin` → Convites: gere os convites dos primeiros membros.

## 6. Teste de fumaça (depois de cada deploy importante)

- [ ] Página inicial abre; `/manifest.webmanifest` responde.
- [ ] Link mágico chega e abre logado (testar abrindo o e-mail em **outro** navegador).
- [ ] Rito completo com um convite novo → Selo aparece.
- [ ] Oráculo responde e mostra "restam N hoje"; o painel do admin mostra o custo.
- [ ] Fórum: relato com foto aparece em outra janela sem recarregar.
- [ ] Celular: "Adicionar à tela inicial"; com o modo avião, o Selo abre.

## 7. Domínio próprio

- **[você]** Comprar o domínio. Vercel → Project → Domains → adicionar, seguindo os registros DNS que ela pede.
- Rodar o script do passo 1.4 de novo com o novo `SITE_URL`.
- No Google (passo 4), adicionar o domínio na tela de consentimento.

## Voltar atrás

- **Site:** Vercel → Deployments → no deploy anterior, "Promote to Production".
- **Service worker com problema:** ver "Desligar o service worker" no README.
- **Banco:** as migrações só somam. Backup diário vem no plano Pro; no Free, exporte com `npx supabase db dump -f backup.sql` antes de mudanças grandes.
