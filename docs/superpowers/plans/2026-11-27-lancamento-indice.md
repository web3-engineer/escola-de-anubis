# Preparação do lançamento: índice de execução

> Para Claude: leia `AGENTS.md`, este índice e o plano da etapa antes de trabalhar. Este documento organiza trabalho futuro; sua criação não autoriza executar migrações, enviar notificações, publicar ou alterar configurações de produção.

**Objetivo:** preparar uma versão confiável da Escola de Anúbis para lançamento, preservando a identidade do produto e o acesso por codinome e senha, sem conta Google.

**Referência observada:** checkout `400d923`, 26/11/2026. O app já tem produção na Vercel e Supabase; confirme o estado atual antes de cada etapa. A documentação anterior pode estar desatualizada, inclusive `docs/DEPLOY.md` e `docs/pack-correcoes.md`. Não trate histórico ou configuração local como prova do estado atual de produção.

**Tecnologia:** Next.js 16, React 19, TypeScript, Supabase Auth/Postgres/RLS/Storage, Vercel, Vitest, Web Push e Anthropic. Respeite a versão de Node do `package.json` e consulte `node_modules/next/dist/docs/` conforme `AGENTS.md`.

## Ordem e dependências

| Ordem | Plano | Resultado esperado | Dependência |
|---|---|---|---|
| 1 | [Acesso e autorização](2026-11-27-lancamento-01-acesso.md) | Suspensão, regras do banco e operações sensíveis protegidas | Nenhuma |
| 2 | [Credenciais e recuperação](2026-11-27-lancamento-02-recuperacao.md) | Senhas coerentes e recuperação sem conta externa | Etapa 1 |
| 3 | [Produto e integrações](2026-11-27-lancamento-03-produto.md) | Fluxos principais, loja, Oráculo, PWA e avisos validados | Etapas 1–2 para teste integrado |
| 4 | [Operação e lançamento](2026-11-27-lancamento-04-operacao.md) | Evidências, recuperação, observabilidade e roteiro de publicação | Etapas 1–3 |

## Regras de execução

- [ ] Antes de editar, verificar branch, `git status`, alterações alheias, instruções locais e divergência com produção. Não descartar trabalho existente. Este checkout estava em HEAD destacado; escolha uma branch de trabalho apropriada sem sobrescrever mudanças.
- [ ] Implementar e validar cada etapa em ambiente local ou de homologação isolado. Não apontar testes que criam usuários, apagam dados ou enviam push para produção. Não usar dados pessoais reais em testes.
- [ ] Usar migrations novas, aditivas e reversíveis sempre que possível; jamais editar migrations já aplicadas. Testar com banco isolado, inclusive migração e compatibilidade com contas existentes. Não pressupor que rollback de código reverte o banco.
- [ ] Não imprimir nem registrar senhas, códigos de recuperação, chaves, tokens, conversas ou dados de nascimento. Não copiar segredos para Markdown, fixtures, commits ou logs.
- [ ] Não mudar o caráter do produto: login próprio por codinome e senha, sem Google; loja como vitrine com compra na Shopee; botão de atualização global no centro inferior somente quando há nova versão; preferências de avisos respeitadas, com sugestões da loja ativas por padrão conforme a configuração atual.
- [ ] Ao final de cada etapa registrar arquivos alterados, testes, evidências, pendências e riscos. Não marcar funcionalidade como pronta sem teste correspondente; quando depender de aparelho, credencial, provedor ou decisão humana, indicar bloqueio e próximo passo.
- [ ] Ao concluir os planos, entregar mudanças e roteiro de deploy para revisão. Não publicar nem alterar produção apenas porque este plano existe; seguir a autorização vigente no momento da execução. Não criar commits ou PRs automaticamente salvo se solicitado ou autorizado pelas instruções vigentes.

## Decisões para o responsável pelo produto

- [ ] Confirmar se o cadastro deve continuar aberto ou exigir convite no lançamento. Enquanto não decidido, preservar o comportamento atual e não presumir que porta aberta seja defeito.
- [ ] Definir quem pode recuperar conta por atendimento manual quando todos os códigos forem perdidos, qual prova de identidade será aceita sem e-mail e como resolver disputas. Não criar uma promessa de recuperação sem processo verificável.
- [ ] Confirmar responsáveis por operação, orçamento do Oráculo, canal de suporte, privacidade e janela de publicação antes do lançamento.

## Definição de pronto

Todos os planos concluídos com evidências, decisões acima registradas, vulnerabilidades de acesso bloqueantes resolvidas, testes automatizados e manuais relevantes aprovados, banco e rollback verificados, e validação do responsável pelo produto. Uma etapa pendente ou não verificada permanece explicitamente pendente.
