# Produto e integrações — plano de verificação e ajustes

> Para Claude: usar `superpowers:executing-plans` se disponível; ler o [índice](2026-11-27-lancamento-indice.md). Confirmar o comportamento real antes de concluir que uma funcionalidade precisa ser refeita.

**Objetivo:** garantir que os principais caminhos da Escola funcionem de ponta a ponta em uma versão candidata ao lançamento.

**Arquitetura:** testes automatizados para regras e regressões; teste integrado em homologação com contas e produtos fictícios; verificação em aparelhos reais onde push, instalação ou atualização dependerem do navegador.

**Tecnologias:** Next.js, Supabase, Anthropic, Vercel Schedules, Web Push, Vitest e PWA. **Especificação:** índice e requisitos abaixo.

**Foco de revisão:** dependência indisponível; atualização com rascunho aberto; produto sem foto; usuário desativou avisos; mensagens e histórico do Oráculo sob falha de rede.

## Tarefa 1 — Oráculo e privacidade

**Arquivos:** `app/api/oraculo/route.ts`, `app/(app)/oraculo/`, `components/oraculo/`, `lib/oraculo/`, migrations e testes pertinentes.

- [ ] Testar abertura de conversa anterior, envio de pergunta, estado de pensamento com input travado, renderização da resposta e continuidade com input abaixo. Nova conversa deve reiniciar a experiência. Testar também atualização da página, falha de rede e resposta interrompida, sem perda silenciosa nem envio duplicado.
- [ ] Com duas contas de teste, confirmar que histórico e mensagens de uma não podem ser lidos nem alterados pela outra, inclusive por chamadas diretas. Revisar limites de uso/custo e erros da Anthropic; não registrar texto das conversas, credenciais ou dados astrológicos em logs.
- [ ] Verificar que respostas tratam incerteza e indisponibilidade com clareza, sem alegar pesquisa ou fonte que não foi usada. O pedido de responder a tudo não justifica inventar fatos; registrar como pendência qualquer limitação relevante.
- [ ] Executar os testes existentes de `lib/oraculo/` e `components/oraculo/Chat.test.ts`, acrescentando somente regressões necessárias para problemas encontrados.

## Tarefa 2 — Loja e links

**Arquivos:** `lib/loja/produtos.ts`, `components/loja/`, `app/(app)/loja/`, testes relacionados.

- [ ] Conferir que cada produto exibido tem imagem própria acessível e associada ao produto correto; retirar da vitrine itens sem imagem verificada e registrar nome/link numa lista para posterior curadoria. Não substituir por foto enganosa.
- [ ] Validar abertura dos detalhes e das imagens, link de afiliado e retorno ao app em celular e desktop; a compra acontece na Shopee. Verificar que o ícone de sacola próximo ao perfil abre a loja e que não há filtros indesejados.
- [ ] Verificar que o card de destaque apresenta promoção somente quando ela existir; caso contrário, exibir “boas compras” mantendo a arte aprovada. Não publicar produtos ou promoções reais como parte do teste.

## Tarefa 3 — Atualização do app e navegação

**Arquivos:** `lib/pwa/`, `public/`, `app/api/versao/route.ts`, componentes globais de atualização e `lib/pwa/atualizacao.test.ts`.

- [ ] Validar com duas versões reais em ambiente isolado: botão global no centro inferior aparece quando existe uma atualização e desaparece quando não há; funciona fora do perfil e também no app instalado. Testar quando service worker ainda está instalando, falha de rede e nova sessão.
- [ ] Confirmar que atualizar não descarta silenciosamente texto não salvo, sobretudo no Oráculo e no Caderno; definir proteção e experiência de atualização quando houver edição em andamento. Verificar que recursos essenciais abrem no modo offline dentro do suporte declarado.
- [ ] Testar interface mobile e desktop, claro/escuro, leitura, foco de teclado, contraste e movimento reduzido para animações principais. Corrigir regressões identificadas com evidência visual e testes proporcionais.

## Tarefa 4 — Notificações e agendamento

**Arquivos:** `jobs/avisos-loja.ts`, `api/avisos-loja.mjs`, `vercel.json`, `lib/avisos/`, `app/api/cron/notificacoes/route.ts`, service worker e telas de perfil.

- [ ] Verificar em configuração e execução efetiva que o agendador da loja roda a cada 15 minutos, sem assumir que o cron dos lembretes seja o mesmo. Revisar autenticação do gatilho, concorrência, idempotência, limites de frequência por pessoa e observabilidade de falhas.
- [ ] Confirmar que sugestões da loja são padrão para contas novas conforme implementação atual, mas que escolha explícita de desativar é preservada para contas existentes e em dispositivos diferentes. Preferência no app não equivale a permissão de push do sistema operacional; não tentar contorná-la.
- [ ] Com apenas contas e inscrições de teste em homologação, testar envio, deduplicação, clique abrindo o produto correspondente no app e o próximo clique levando à Shopee. Validar permissões negadas, expiração de inscrição, produto removido e links inválidos.
- [ ] Testar entrega real em ao menos um aparelho compatível e documentar quais navegadores/sistemas foram efetivamente verificados. Se não houver aparelho ou permissão, manter entrega real pendente. Não disparar campanhas para usuários reais durante testes.

**Aceite:** fluxos essenciais aprovados com evidência reproduzível; falhas corrigidas e testadas; pendências de dispositivo e integrações explicitamente registradas. Não publicar nesta etapa sem autorização vigente.
