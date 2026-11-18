# Login por codinome e senha — design curto

**Pedido do dono (18/11):** trocar o link mágico por e-mail e o Google por uma entrada própria e mais privada, nascida do convite: "codinome e senha". Ninguém entrega e-mail nem conta Google à Escola.

## Abordagens consideradas

- **A) Codinome + senha (escolhida pelo dono).** O convite é usado uma vez; a pessoa escolhe codinome e senha e entra sempre com eles.
- B) O próprio convite vira a chave permanente + senha curta. Descartada: chave longa é fácil de perder e o codinome é mais natural.
- Google / link mágico: descartados pelo dono (pouco privados; e-mail exigiria SMTP).

## Como fica

- **Primeiro acesso:** `/rito/convite` (código + 18+ + princípios) → `/rito/credencial` (codinome, senha, repetir senha) → nascimento → perguntas → Selo.
  - O servidor (service role) cria a conta já confirmada, com identificador interno `<codinome>@membros.anubis.invalid` (nenhum e-mail é enviado, nem existe), consome o convite e abre a sessão.
  - Se o convite tiver sido usado por outra pessoa no meio do caminho, a conta recém-criada é apagada e a pessoa recebe o aviso.
- **Volta:** `/rito/entrar` pede codinome + senha. A senha é conferida no navegador direto com o Supabase (o limite de tentativas do Supabase vale por IP de quem tenta, não pelo IP da Vercel). Erro genérico: "Codinome ou senha não conferem."
- **Codinome:** 3 a 24 caracteres, letras minúsculas, números, `.`, `_`, `-`; começa com letra ou número; maiúsculas viram minúsculas. Único. **É privado**: só a pessoa e o admin veem; o nome público continua sendo o "como quer ser chamado" do nascimento. Não muda depois de criado.
- **Senha:** mínimo 8, máximo 72 caracteres.
- **Esqueci a senha:** não há recuperação automática (não há e-mail). O admin, em `/admin/membros`, gera uma senha nova (mostrada uma vez) e passa para a pessoa, que troca em `/conta`.
- **Trocar senha:** `/conta` → senha atual + nova.
- **Admin:** `ADMIN_EMAILS` sai. O dono cria a própria credencial de admin uma vez pelo terminal: `node scripts/criar-admin.mjs <codinome>` (pede a senha sem mostrar).
- **Supabase Auth:** cadastro público desligado (`enable_signup = false`): só o servidor cria contas, então ninguém contorna o convite pela chave pública. Google desligado. O provedor de e-mail continua ligado porque é ele que faz a conferência de senha.
- **Sai do código:** formulário de e-mail/Google, `/auth/callback`, `/auth/confirmar`, modelo de e-mail, `ADMIN_EMAILS`, script de Auth por Management API.

## Banco

- `profiles.codinome text unique` (formato checado no banco).
- `handle_new_user` lê o codinome de `raw_app_meta_data` (só o servidor escreve ali) e usa "Centelha" como nome inicial, para o codinome não aparecer.
- `proteger_perfil` impede o membro de mudar o próprio codinome.

## Não-objetivos

- Recuperação de senha automática, 2FA, troca de codinome.

## Decisões do Claude (o dono pode corrigir)

- Codinome privado (é metade da credencial).
- Domínio interno `.invalid` (reservado, nunca entrega e-mail).
- Senha nova do admin com 12 caracteres sem ambíguos.
