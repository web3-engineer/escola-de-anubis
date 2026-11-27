# Acesso e autorização — plano de implementação

> Para Claude: usar a skill `superpowers:executing-plans` se disponível. Execute os itens em ordem e registre evidências. Contexto e restrições: [índice](2026-11-27-lancamento-indice.md).

**Objetivo:** impedir que contas suspensas e permissões incoerentes contornem as regras de acesso, preservando membros e convites existentes.

**Arquitetura:** autorização no servidor e no Postgres/RLS; a interface é apenas apresentação. Migrar políticas sem remover o acesso legítimo nem fazer testes destrutivos em produção.

**Tecnologias:** Next.js server actions, Supabase Auth, PostgreSQL/RLS, Vitest e pgTAP. **Especificação:** índice do lançamento e requisitos deste plano.

**Foco de revisão:** sessão antiga de suspenso; admin suspenso; membro com rito incompleto; titular tentando mudar campos protegidos; membro legítimo após migração.

## Tarefa 1 — Levantar regras efetivas

**Arquivos:** `lib/sessao.ts`, `lib/admin/acoes.ts`, `proxy.ts`, `supabase/migrations/`, `supabase/tests/rls.test.sql`.

- [ ] Conferir em ambiente seguro as definições atuais de `public.eh_admin`, `public.eh_membro`, `public.proteger_perfil`, grants e políticas aplicadas; registrar diferenças em relação ao repositório. A inspeção anterior encontrou `eh_admin` sem checagem de suspensão e `eh_membro` aceitando etapas anteriores a `completo`; reconfirmar antes de alterar.
- [ ] Mapear rotas e ações que exigem membro ou administrador, incluindo chamadas diretas a tabelas e funções. Preservar acesso mínimo necessário ao rito, logout, suporte e exclusão de conta.

## Tarefa 2 — Suspensão e privilégio administrativo

**Arquivos:** `lib/sessao.ts`, `lib/admin/acoes.ts`, nova migration em `supabase/migrations/`, `supabase/tests/rls.test.sql` e testes de sessão conforme padrão existente.

- [ ] Criar testes negativos para usuário suspenso com sessão já válida: não pode executar ações de membro protegidas; admin suspenso não pode agir como admin, redefinir senha nem acessar dados protegidos. Incluir usuário não suspenso como controle.
- [ ] Fazer as verificações centrais de membro/admin e a função `eh_admin` rejeitarem contas suspensas; auditar políticas que concedem acesso ao dono sem passar por `eh_membro`. Não bloquear indevidamente logout, recuperação ou exclusão previstos no fluxo.
- [ ] Investigar e aplicar revogação de sessões quando a suspensão ocorrer, usando API suportada pelo projeto; manter a checagem no servidor e no banco mesmo quando a revogação não for imediata. Testar suspensão e eventual reativação.
- [ ] Executar os testes de sessão e RLS no banco isolado; demonstrar que não há autorização por perfil em cache ou apenas por esconder botões.

## Tarefa 3 — Integridade do rito

**Arquivos:** `app/rito/acoes.ts`, `lib/sessao.ts`, nova migration e `supabase/tests/rls.test.sql`.

- [ ] Escrever testes que mostrem que uma conta autenticada não consegue se promover diretamente ao rito completo, nem acessar funções exclusivas de membro antes de completar as etapas; o percurso legítimo deve continuar funcionando. Testar usuário anônimo e usuário de outra conta.
- [ ] Alinhar `eh_membro` e políticas relevantes a `rito_etapa = 'completo'`, com exceções explícitas para funcionalidades necessárias durante o rito. Proteger transições no banco e ajustá-las no servidor com uma interface autorizada, sem confiar em campos enviados pelo cliente.
- [ ] Testar percurso completo, contas que já estão em cada etapa e chamadas diretas ao banco, sem alterar registros existentes em produção. Registrar qualquer decisão sobre membros parcialmente cadastrados.

## Tarefa 4 — Exclusão de conta e ações sensíveis

**Arquivos:** `lib/perfil/acoes.ts`, `components/perfil/`, testes novos e configurações de autenticação pertinentes.

- [ ] Criar testes: sessão válida sem reautenticação recente não exclui conta; senha incorreta não exclui; confirmação e verificação corretas apagam apenas a própria conta; falhas não expõem segredos.
- [ ] Exigir confirmação de identidade no servidor para exclusão e demais operações sensíveis; usar mecanismo de reautenticação suportado, com limite de tentativas, e não confiar em uma flag fornecida pelo navegador. Preservar a possibilidade de exclusão para quem interrompeu o rito.
- [ ] Verificar cascatas e remoção de arquivos com dados fictícios; documentar comportamento se uma etapa falhar e como retomar com segurança.

**Aceite:** testes de autorização e de rito passam localmente, fluxos legítimos permanecem funcionais, migration e rollback compatível estão documentados. Não aplicar em produção nesta etapa sem autorização vigente.
