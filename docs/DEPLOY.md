# Deploy da Escola de Anúbis

Produção = **servidor próprio com Docker** (o site, o agendador, o preparo de mídias e as lives, atrás do Caddy) + **Supabase cloud** (banco, login, fotos, tempo real).
Endereço: `https://escoladeanubis.com.br`.

Marcado com **[você]**: precisa da sua conta, senha ou cartão. O resto o Claude pode rodar.

## 0. Antes de começar

- **[você]** Chave da Anthropic: console.anthropic.com → API Keys. Cobra por uso; o limite diário por membro (padrão 20 perguntas) segura o custo.
- O servidor precisa de Docker com Compose e de um Caddy rodando em Docker. O `git push` **não** publica: quem publica é o `deploy/publicar.sh`.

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

## 2. Servidor

Nos comandos, `<servidor>` é `usuario@ip` e `<chave>` é a sua chave SSH.

### 2.1 Chaves **[você]**

Todas ficam num arquivo só, `/opt/escola-de-anubis/.env`, no servidor. Nunca no git.

| Variável | Valor |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | chave `anon` (pública) |
| `SUPABASE_SERVICE_ROLE_KEY` | chave `service_role` (**secreta**; é ela que cria as credenciais) |
| `ANTHROPIC_API_KEY` | a chave do passo 0 |
| `VOZ_URL`, `VOZ_RESERVA_URL` | já vêm do `docker-compose.yml`. A voz que lê os livros é o serviço `voz` (pasta `voz/`, modelos abertos, licenças em `voz/LICENCAS.md`); a reserva é o motor da Zaeon, no mesmo servidor |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | chave pública do push (lembretes do ritual) |
| `VAPID_PRIVATE_KEY` | chave privada do push (**secreta**) |
| `VAPID_SUBJECT` | `mailto:` com um contato seu |
| `SHOPEE_APP_ID`, `SHOPEE_SECRET` | Open API do portal de afiliados da Shopee (**secreta**). Sem as duas, o Programa de Afiliados não abre. Preencha com `deploy/chaves-shopee.sh` |
| `LIVEKIT_URL`, `LIVEKIT_WSS`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | lives. Quem cria e grava é o `deploy/live/instalar.sh` (2.4). Sem as quatro, a live não aparece no app |
| `PORTA_ABERTA` | `1` deixa entrar sem convite; vazio exige convite |
| `REDE_CADDY` | nome da rede Docker do Caddy (veja 2.2) |

As `NEXT_PUBLIC_*` são gravadas no site na construção: depois de trocar uma, publique de novo.
O par VAPID se gera uma vez (`node scripts/gerar-vapid.mjs`). **Não** gere outro depois, senão as inscrições de push deixam de valer.

Criar o arquivo no servidor, colar as chaves e fechar a leitura para os outros usuários:
```bash
ssh -t -i <chave> <servidor> 'mkdir -p /opt/escola-de-anubis && touch /opt/escola-de-anubis/.env && chmod 600 /opt/escola-de-anubis/.env && nano /opt/escola-de-anubis/.env'
```

### 2.2 Caddy

O Caddy do servidor é compartilhado: um erro na configuração derruba os outros sites. Sempre com cópia e validação.

1. Descobrir a rede dele e pôr o nome em `REDE_CADDY`:
   ```bash
   docker inspect <container do caddy> --format '{{range $n, $_ := .NetworkSettings.Networks}}{{$n}} {{end}}'
   ```
2. Copiar o Caddyfile atual para um backup com data.
3. Somar o bloco de [`deploy/Caddyfile`](../deploy/Caddyfile) ao arquivo.
4. Validar. Só com "Valid configuration", recarregar (não reiniciar: recarregar não derruba os sites):
   ```bash
   docker exec <container do caddy> caddy validate --config /etc/caddy/Caddyfile
   ```
   ```bash
   docker exec <container do caddy> caddy reload --config /etc/caddy/Caddyfile
   ```

### 2.3 Publicar

Na raiz do projeto, com tudo salvo em commit:
```bash
SERVIDOR=<servidor> CHAVE=<chave> deploy/publicar.sh
```
O script envia o commit, constrói a imagem no servidor, troca a versão e espera o site responder. O site fica alguns segundos fora durante a troca.

### 2.4 Lives

O LiveKit roda neste mesmo servidor, sem conta nem mensalidade, num conjunto à parte (`/opt/escola-de-anubis/live`): publicar o site não derruba quem está ao vivo.

1. **[você]** Na Hostinger, em DNS: registro **A** de `live` para o IP do servidor.
2. Com o site já publicado (é ele que cria o volume das mídias):
   ```bash
   SERVIDOR=<servidor> CHAVE=<chave> deploy/live/instalar.sh
   ```
   As chaves são criadas no próprio servidor e não aparecem na tela.
3. Somar [`deploy/live/Caddyfile`](../deploy/live/Caddyfile) ao Caddy, com cópia, validação e `reload` como em 2.2.
4. Publicar o site de novo, ou, na pasta da versão, `APP_VERSAO=<versão> docker compose up -d --force-recreate --wait`, para ele ler as chaves.

Portas abertas para fora: 7891/tcp e 7892-7895/udp. Se o provedor do servidor tiver firewall próprio, libere as duas. Numa rede que só deixa passar a porta 443, a live não abre.

Limites: 300 pessoas por live, quem transmite mais 3 convidados, 3 horas cada, duas gravações ao mesmo tempo. O teto real é a internet do servidor: cada pessoa assistindo usa de 1 a 2 Mbps.

### 2.5 Vídeos e áudios

Ficam no volume `escola-de-anubis_midias` (`/midias` dentro dos contêineres), não no Supabase. O serviço `midias` converte tudo para 720p e apaga o original. Com menos de 8 GB livres no disco, o app para de receber vídeos e avisa a pessoa. Este volume **não** tem cópia de segurança automática.

## 3. Sua credencial de admin **[você]**

Uma vez, no terminal, na pasta do app (a senha é pedida e não aparece):
```bash
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co SUPABASE_SERVICE_ROLE_KEY=<service_role> node scripts/criar-admin.mjs <codinome>
```
Rodar de novo com o mesmo codinome troca a senha.

**Porta aberta (alternativa):** com `PORTA_ABERTA=1` no `.env` do servidor (e uma nova publicação), o convite fica opcional: os primeiros entram sem código, escolhem codinome e senha, e depois você promove quem quiser a admin no banco:
```sql
update public.profiles set papel = 'admin' where codinome in ('fulano', 'ciclana');
```
Para fechar: apague o valor de `PORTA_ABERTA` no `.env` e publique de novo; o convite volta a ser obrigatório.

## 4. Primeiro acesso

1. Abra o site → "Já sou aluno" → codinome e senha. Você pula o convite.
2. Faça o rito (nascimento + perguntas) para ganhar o seu Selo.
3. `/admin` → Convites: gere os convites dos primeiros membros. Cada pessoa usa o convite uma vez e escolhe codinome e senha.
4. Quem esquecer a senha: `/admin` → Membros → "Nova senha", e passe a provisória para a pessoa (ela troca em "Minha conta").

## 5. Teste de fumaça (depois de cada deploy importante)

- [ ] Página inicial abre; `/manifest.webmanifest` responde.
- [ ] Convite novo → codinome + senha → rito completo → Selo aparece.
- [ ] Sair e entrar de novo com codinome e senha; senha errada mostra "não conferem".
- [ ] Oráculo responde e mostra "restam N hoje"; o painel do admin mostra o custo.
- [ ] Fórum: relato com foto aparece em outra janela sem recarregar.
- [ ] Fórum: publicar um vídeo e um áudio; os dois tocam em outro aparelho.
- [ ] Live: abrir em um celular no 4G e assistir em outro; encerrar e ver a gravação no mural.
- [ ] Celular: "Adicionar à tela inicial"; com o modo avião, o Selo abre.
- [ ] Ritual: em `/ritual`, cortar o baralho, a carta vira e a leitura aparece; recarregar mostra a mesma carta; o diário e o códice listam a carta.
- [ ] Lembretes: ligar o lembrete depois do ritual; o log do agendador (seção 7) mostra "Ciclo de lembretes do ritual concluído" a cada 15 minutos. No iPhone, o push só chega com a Escola instalada na tela inicial.

## 6. Domínio

- **[você]** Na Hostinger, em DNS de `escoladeanubis.com.br`: registro **A** de `@` para o IP do servidor (apagando o de estacionamento) e **CNAME** de `www` para `escoladeanubis.com.br`.
- O Caddy emite o certificado sozinho quando o domínio passa a apontar para o servidor.
- Conferir `site_url` no passo 1.4 com o endereço novo. A digital (passkey) também depende do domínio: `rp_id` é `escoladeanubis.com.br`.
- Quem instalou o app ou ligou os avisos no endereço antigo precisa fazer isso de novo no novo.

## 7. Agendador

O serviço `agendador` do `docker-compose.yml` roda `jobs/agendador.ts` a cada 15 minutos (:00, :15, :30, :45): lembretes do ritual, sugestões da loja e, uma vez por dia (4h de Brasília e sempre que o serviço sobe), as vendas dos afiliados. Não há rota pública. Se uma rodada travar por 10 minutos, o processo sai e o Docker o levanta. O índice único de `notificacoes` impede aviso duplicado.

Ver os últimos registros e rodar na mão, no servidor:
```bash
docker logs --tail 20 escola-de-anubis-agendador-1
```
```bash
docker exec escola-de-anubis-agendador-1 node agendador.cjs --uma-vez
```

A rota `GET /api/cron/notificacoes` continua existindo para um agendador externo, com `Authorization: Bearer <CRON_SECRET>`. Sem `CRON_SECRET` ela sempre responde 401.

### A voz da madrugada

O serviço `midias` grava, da meia-noite às 6h de Brasília, os livros da Escola na voz padrão (`jobs/voz-madrugada.ts`), para ninguém esperar pela voz. Começa pelo capítulo 1 de todos os livros, para quando alguém está ouvindo e continua na noite seguinte de onde parou. Livros pessoais não entram. Usa até 80% de `VOZ_ALVO_MB` e nunca deixa o disco com menos de 8 GB livres. O resumo de cada noite sai em `docker logs escola-de-anubis-midias-1` ("Voz da madrugada").

## 8. Desligar a Vercel **[você]**

Só depois do teste de fumaça no endereço novo. Enquanto o projeto existir lá, a publicação antiga volta a rodar os lembretes quando a conta for desbloqueada, e cada `git push` tenta publicar. Vercel → projeto → Settings → Git → Disconnect e, quando não precisar mais voltar atrás, Delete Project.

## Voltar atrás

- **Site:** o servidor guarda as três últimas versões. Nele:
  ```bash
  cd /opt/escola-de-anubis/versoes/<anterior> && APP_VERSAO=<anterior> docker compose up -d --wait
  ```
- **Caddy:** restaurar o backup do passo 2.2, validar e recarregar.
- **Service worker com problema:** ver "Desligar o service worker" no README.
- **Banco:** as migrações só somam. Backup diário vem no plano Pro; no Free, exporte com `npx supabase db dump -f backup.sql` antes de mudanças grandes.
