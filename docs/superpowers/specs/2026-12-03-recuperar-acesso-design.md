# Recuperar o acesso: digital, frase e pedido ao admin

## Por quê

A conta da Escola é só codinome + senha, sem e-mail de verdade (por baixo, `codinome@membros.anubis.invalid`, que nunca
recebe nada). Quem esquece a senha (ou o codinome) hoje só volta se um admin gerar uma senha provisória em
`/admin/membros`; e quando o próprio admin esquece, só o script com a chave do servidor resolve. Foi o que aconteceu com
o dono da Escola. O objetivo é que o membro consiga voltar sozinho, sem abrir mão do "sem e-mail, sem rastro fora daqui".

## Objetivos

1. **Entrar com a digital/rosto (passkey)**: entrar sem lembrar senha nem codinome, no aparelho onde ativou (ou nos que
   sincronizam com a conta Apple/Google da pessoa).
2. **Frase de recuperação**: 6 palavras que, sozinhas, devolvem o codinome e permitem escolher uma senha nova.
3. **Pedido ao admin**: quem não tem nada disso deixa um contato; os admins são avisados e resolvem com a "Nova senha" que
   já existe.

## Não-objetivos e anti-objetivos

- Nada de e-mail, telefone, WhatsApp ou SMS guardado na conta. (WhatsApp foi considerado e descartado: custo por mensagem,
  aprovação da Meta/Twilio e guardar o telefone de cada membro.)
- Passkey não substitui a senha: é uma porta a mais. Senha continua existindo e obrigatória na criação.
- Anti-objetivo: a recuperação virar a porta mais fraca. Adivinhar frases ou inundar os admins com pedidos tem que ser
  impraticável; a frase nunca fica legível no banco, nem para admin.
- Anti-objetivo: guardar o contato de quem pediu ajuda além do necessário.

## Abordagens consideradas

| Caminho | Troca | Decisão |
|---|---|---|
| E-mail opcional com link | Quebra o "sem e-mail" e exige serviço de envio | Descartado |
| Código pelo WhatsApp (Supabase + Twilio) | Pago por mensagem, aprovação da Meta, guarda telefone | Descartado |
| Código por robô do Telegram | Grátis, mas cada membro liga o Telegram antes, e é tudo construído à mão | Descartado (passkey resolve o mesmo) |
| **Passkey + frase + pedido ao admin** | Passkey e frase exigem ativação prévia; o admin cobre quem não ativou | **Escolhido pelo dono** |

## Como fica

### 1. Passkey (digital/rosto)

- Usa a API de passkeys do próprio Supabase Auth (`supabase.auth.registerPasskey()`, `signInWithPasskey()`,
  `auth.passkey.*` em `@supabase/auth-js` 2.119). Nada de tabela própria.
- **Ativar**: em `/conta`, seção "Entrar com digital": botão "Ativar neste aparelho", lista das passkeys da pessoa (nome
  amigável + data) com "Remover". Também oferecido uma vez logo depois de criar a credencial no rito (ver 2), com "Agora
  não".
- **Entrar**: em `/rito/entrar`, botão "Entrar com digital" acima do formulário (cerimônia modal; o campo de codinome
  também ganha `autocomplete="username webauthn"` para o preenchimento automático). Depois de entrar, segue o mesmo
  `depoisDeEntrar()` da senha.
- Só aparece onde o navegador suporta WebAuthn (`PublicKeyCredential` existe); senão os botões somem.
- **Configuração**: local em `supabase/config.toml` (`[auth.passkey] enabled = true`, `[auth.webauthn]` com rp_id
  `localhost` e origens do dev). Em produção, ligar no painel do Supabase com rp_id `escola-de-anubis.vercel.app` e a
  origem `https://escola-de-anubis.vercel.app`; isso é um passo do dono (ou com o OK dele) e o botão só vai ao ar
  depois de testado em produção. Uma variável `NEXT_PUBLIC_PASSKEY` (ligada = "1") esconde a interface enquanto
  produção não estiver configurada.

### 2. Frase de recuperação

- **Formato**: 6 palavras da lista portuguesa oficial do BIP-39 (2.048 palavras, licença MIT, vendorizada em
  `lib/rito/palavras.ts` com a fonte citada), sorteadas com `crypto.getRandomValues` sem viés. ~66 bits.
- **Normalização** para conferir: minúsculas, sem acento, espaços múltiplos viram um. A lista do BIP-39 é única nas 4
  primeiras letras, então aceitar palavras pelo prefixo de 4 letras é um extra barato (decisão do construtor).
- **Guarda**: tabela `recuperacao_frases (user_id pk → profiles, frase_hash text unique, criada_em)`; só o service role
  acessa (RLS ligado, sem políticas, `revoke all` de anon/authenticated). Hash = SHA-256 da frase normalizada. O membro
  sabe se tem frase por uma coluna `profiles.frase_em timestamptz` (data, nunca o hash).
- **Mostrar**: a frase aparece uma única vez, em tela própria, com "Copiar" e a caixa "Anotei em lugar seguro" que libera
  o botão de seguir. Nunca vai para cookie, URL, log ou banco em claro.
- **Membros novos**: nova etapa no rito logo depois de `criarCredencial`: `/rito/frase`. Ao abrir, se a pessoa ainda não
  tem frase, o servidor gera e mostra; se já tem (recarregou), diz que já foi gerada e que pode gerar outra em `/conta`.
  Na mesma tela, a oferta de ativar a digital. Depois segue para o destino normal (`aposLogin`).
- **Membros atuais**: em `/conta`, seção "Frase de recuperação": "Gerar frase" (ou "Gerar outra", que invalida a
  anterior), sempre pedindo a senha atual. Quem não tem frase recebe
  um aviso único (notificação tipo `conta`) apontando para `/conta#frase`, criado pela migração para os membros atuais.
- **Usar**: `/rito/recuperar`, aba "Tenho a frase": frase + nova senha (2×). O servidor confere o hash; se bater, troca a
  senha (`auth.admin.updateUserById`), gera uma frase nova (a usada deixa de valer), abre a sessão e mostra: o codinome
  ("Seu codinome é …") e a frase nova, uma vez, com o mesmo "Anotei". Se a conta estiver suspensa, não entra (mesma regra
  do login).
- **Contra adivinhação**: tabela `recuperacao_tentativas (chave text, criada_em)`; chave = SHA-256 do IP. No máximo 5
  tentativas erradas de frase por IP por hora e 50 no total por hora (proteção contra muitos IPs); passou disso, a
  mensagem é "Muitas tentativas. Espere uma hora." Linhas com mais de 1 dia são apagadas na própria checagem. A resposta
  a uma frase errada é sempre a mesma, sem dizer se a frase existe.

### 3. Pedido ao admin

- `/rito/recuperar`, aba "Não tenho a frase": codinome (opcional, "se lembrar"), contato para receber a senha
  (obrigatório, texto livre até 120 caracteres: "Telegram @…, WhatsApp …") e uma mensagem opcional (até 500).
- Grava em `recuperacao_pedidos (id, codinome text null, contato text, mensagem text null, criado_em, resolvido_em null,
  resolvido_por null)`; só service role e admins leem (política para `eh_admin()`).
- Limite: 3 pedidos por IP por dia (mesma tabela de tentativas, outra chave) e 30 por dia no total.
- Avisa cada admin não suspenso com uma notificação (tipo `recuperacao`, href `/admin/membros#pedidos`). O índice único
  de notificações é por usuário+tipo+dia, então é no máximo um aviso por admin por dia (conflito ignorado); os pedidos
  seguintes do mesmo dia aparecem só na lista do admin. O aviso da frase usa outro tipo (`conta`).
- Em `/admin/membros`, seção "Pedidos de acesso" no topo: cada pedido com codinome (e, se existir, o membro
  correspondente com o botão "Nova senha" ao lado), contato, mensagem, data e "Resolvido". "Resolvido" apaga contato e
  mensagem (ficam só codinome, datas e quem resolveu).
- Pedidos não resolvidos com mais de 30 dias são apagados (na própria leitura da lista ou no job de avisos já existente).
- A tela de confirmação para quem pediu: "Pedido entregue. Um guardião vai falar com você pelo contato que deixou." Não
  diz se o codinome existe.

### Tela de entrada

`/rito/entrar` ganha: "Entrar com digital" (se ativo) e o link "Esqueci a senha ou o codinome" → `/rito/recuperar`.

## Restrições

- Next.js 16.4 (ler `node_modules/next/dist/docs/` antes), React 19, Supabase com RPCs `security definer` e
  `search_path = ''` quando precisar de função, pgTAP para a migração, Vitest para a lógica.
- Textos em português, no tom da Escola (sem jargão técnico: "digital", não "passkey/WebAuthn").
- Migração nova em `supabase/migrations/`; aplicar em produção só com OK do dono, antes do push para `main`
  (main publica sozinho).

## Fica para o construtor

Nomes de componentes e arquivos, layout das seções, o texto exato das telas dentro do tom, e se a contagem de
tentativas vive numa RPC ou na ação do servidor.

## Decisões tomadas depois da leitura do construtor

Marcadas como decisão minha (Claude), não do dono; ele pode corrigir.

1. **Conta suspensa**: hoje o login não barra suspensos (cada recurso confere `suspenso`). A recuperação segue a mesma
   regra: frase e digital abrem a sessão de quem está suspenso, e o app continua barrando os recursos como hoje. Isso
   substitui o "não entra" da seção 2.
2. **Sessão depois da frase**: o servidor troca a senha, entra com `signInWithPassword` (como `criarCredencial`) e
   encerra as outras sessões da conta (`signOut({ scope: "others" })`). As digitais continuam valendo; em `/conta` a
   pessoa vê a lista e remove a de um aparelho perdido.
3. **IP para os limites**: primeiro valor de `x-forwarded-for` (a Vercel sobrescreve esse cabeçalho), senão
   `x-real-ip`, senão a chave `"sem-ip"` (que divide um limite só). Guardado como SHA-256. Limite global da frase sobe
   para 1.000 erros por hora (só um freio de sanidade: com ~66 bits, adivinhar é inviável mesmo com muitos IPs, e um
   teto baixo deixaria um atacante travar a recuperação de todos). Pedidos ao admin: 3 por IP por dia e 50 no total.
4. **Tipos de aviso**: a migração recria `notificacoes_tipo_check` partindo da lista atual (`ritual, ceu, forum, loja,
   comunicado, balanca`, da migração da balança) e soma `conta` e `recuperacao`. Nenhum dos dois entra no ciclo de
   lembretes nem gera push; só aparecem na lista de avisos. O aviso único "gere sua frase" vai só para membros com rito
   completo e não suspensos.
5. **Domínio da digital**: rp_id `escola-de-anubis.vercel.app`. Digitais só funcionam nesse endereço (não em prévias);
   se a Escola mudar de domínio, cada um reativa a digital (a frase e a senha continuam valendo). Local: `localhost`,
   origens `http://localhost:3000` e `http://127.0.0.1:3000` (o dev roda em 3000; ajustar se o servidor local usar
   outra porta). `NEXT_PUBLIC_PASSKEY` é lida no build: ligar exige novo deploy.
6. **Interface da digital**: só o botão "Entrar com digital" (cerimônia modal). Sem preenchimento condicional ao abrir
   a página; o `autocomplete="username webauthn"` no campo fica, sem chamada extra.
7. **Pedido sem codinome ou com codinome que não existe**: o admin vê o contato e a mensagem e resolve por fora
   (pergunta à pessoa); a lista mostra "codinome não encontrado" quando não bate. Nenhuma busca extra.
8. **Lista BIP-39**: vendorizada do repositório oficial `bitcoin/bips` (`bip-0039/portuguese.txt`), com o cabeçalho
   citando a fonte e a licença; um teste confere 2.048 palavras únicas e únicas nas 4 primeiras letras.

## Mudanças durante a implementação (revisões)

- **Entrada depois da frase acontece no navegador.** `recuperarComFrase` só troca a frase e a senha e encerra todas as
  sessões da conta no servidor (cliente admin temporário, `signOut({ scope: "global" })`), sem gravar cookies; o
  navegador entra com a senha nova em seguida. Motivo: uma Server Action que grava cookies faz o Next redesenhar
  `/rito/recuperar`, cujo redirecionamento de quem está logado escondia a frase nova.
- **A frase do rito só é gerada no clique** ("Mostrar minha frase"), nunca ao abrir a página, e só para quem ainda não
  completou o rito. Membros completos vão para `/conta#frase`, onde a senha atual é exigida.
- **`/rito/recuperar` é rota pública** (`lib/rotasPublicas.ts`).
- **A frase aceita números e pontuação** (como fica anotada: "1. abacate, 2) …") e ignora caracteres invisíveis.
- **No painel**, o admin é orientado a confirmar quem é a pessoa antes de gerar a senha provisória.
- **`profiles.frase_em` não existe**: `/conta` lê `recuperacao_frases.criada_em` pelo cliente admin.
- **Lista de palavras** vem de `@scure/bip39` (lista portuguesa oficial).
- **Origens locais da digital**: porta 3100 (`.claude/launch.json`).
