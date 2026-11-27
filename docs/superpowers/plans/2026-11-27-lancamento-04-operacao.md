# Operação e lançamento — plano de preparação

> Para Claude: usar `superpowers:executing-plans` se disponível. Ler o [índice](2026-11-27-lancamento-indice.md) e os relatórios das etapas anteriores. Este plano prepara um lançamento; não é autorização independente para publicar.

**Objetivo:** produzir uma candidata verificável, com recuperação, monitoramento e roteiro operacional adequados ao app já em produção.

**Arquitetura:** CI/testes locais e homologação separados de produção; migrações testadas e reversão documentada; verificação de serviços e segredos sem revelar valores.

**Tecnologias:** Next.js/Vercel, Supabase, Vitest, PostgreSQL/pgTAP e Web Push. **Especificação:** índice e requisitos abaixo.

**Foco de revisão:** migração parcialmente aplicada; rollback do app incompatível com banco; segredo ausente; agendador duplicado; falha depois de uma atualização do service worker.

## Tarefa 1 — Inventário e configuração

**Arquivos:** `docs/DEPLOY.md`, `.env.example`, `vercel.json`, `supabase/config.toml`, `package.json` e novas migrations.

- [ ] Conferir projeto/ambiente, branch, commit candidato, runtime Node, domínio, configurações Vercel e Supabase, migrations aplicadas e pendentes, políticas RLS, buckets, agendadores e variáveis necessárias. Registrar somente nomes e presença/ausência de segredos, nunca valores.
- [ ] Identificar divergências entre `docs/DEPLOY.md` e configuração efetiva, inclusive agendador da loja (`vercel.json`) versus cron de lembretes (`/api/cron/notificacoes`). Atualizar a documentação com evidências, sem presumir frequência, planos ou custos de fornecedores; conferir documentação oficial atual quando necessário.
- [ ] Confirmar decisão de porta aberta/convite, responsáveis, canal de suporte, política de privacidade, backup e limites de custo. Não inventar texto jurídico nem declarar conformidade sem análise apropriada.

## Tarefa 2 — Qualidade e recuperação

- [ ] Em checkout limpo da candidata, rodar `npm ci`, `npm run lint`, `npm test` e `npm run build`; registrar resultado e diferenças de ambiente. Executar pgTAP/RLS em banco isolado, incluindo migrations novas, e registrar os comandos específicos e resultados.
- [ ] Ensaiar migração a partir de cópia anonimizada ou dados sintéticos representativos, com membros já existentes e contas em diferentes etapas; verificar integridade, compatibilidade da versão anterior e duração. Nunca restaurar cópia de produção sobre banco ativo.
- [ ] Verificar que existe backup recuperável e realizar ensaio de restauração em projeto isolado, cobrindo banco e arquivos necessários; registrar momento e limitações. Preparar sequência de rollback do código, banco e service worker; deixar claro quando a reversão não é automática ou pode causar perda.
- [ ] Preparar acompanhamento para erros de autenticação, autorização, Oráculo, custo, agendadores, push e falhas de imagem, com alertas úteis e dados mínimos; não registrar credenciais ou conteúdo privado.

## Tarefa 3 — Roteiro para publicação

- [ ] Preparar lista ordenada de pré-requisitos, janelas, responsáveis, migrations, configurações e comandos exatos específicos ao ambiente, com verificação entre passos. Identificar operações irreversíveis ou de risco e como interromper.
- [ ] Preparar teste de fumaça pós-publicação: entrada por codinome/senha, proteção de suspensão e admin, recuperação, percurso do rito, Oráculo e histórico, loja e links, atualização do app, preferências de avisos e agendadores. Usar contas de teste e não enviar avisos em massa.
- [ ] Definir métricas e sinais de interrupção/rollback e responsável pelo acompanhamento após publicação. Verificar que o rollback de código é compatível com as migrations aplicadas e que nenhum agendamento é duplicado.
- [ ] Entregar relatório com commit candidato, resultados, pendências, evidências e roteiro revisável. Só aplicar migrations/configuração ou publicar quando houver autorização vigente para isso; este documento sozinho não é essa autorização.

**Aceite:** comandos e evidências disponíveis, backup restaurado em ambiente isolado, decisões e pendências claras, roteiro de publicação e rollback revisados. Não declarar lançamento pronto se qualquer teste ou dependência crítica estiver pendente.
