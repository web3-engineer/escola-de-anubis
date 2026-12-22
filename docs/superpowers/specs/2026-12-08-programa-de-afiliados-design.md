# Programa de Afiliados — design

Conversado com o dono entre 06 e 08/12/2026. Projeto 2 da nova identidade (o mockup é `docs/design/mockups/afiliados.webp`). A Hotmart (e-books e cursos) vem depois, com design próprio.

## Por quê

Espalhar a Escola. Os membros divulgam os produtos da Loja fora do app; quem recebe o link conhece o nome da Escola junto com o produto, e o membro ganha uma parte da comissão que a Shopee paga à Escola. A Escola continua fechada, só por convite (os convites dos membros já existem).

O dono quer tudo em nível de produção: nada de "em breve". O que não puder funcionar de verdade não aparece.

## Objetivos

- Cada membro afiliado tem um link próprio por produto, que abre uma página pública da Escola com o produto e leva à Shopee com o código do membro.
- O app conta os cliques na hora e credita as vendas uma vez por dia, a partir do relatório da Shopee.
- O membro acompanha cliques, vendas, saldo e pagamentos.
- O dono define a porcentagem e o mínimo, paga por Pix uma vez por mês e marca como pago.
- Os dados de pagamento (nome completo, CPF, chave Pix) são coletados numa tela formal e protegidos.

## Fora deste trabalho

- E-books e cursos (Hotmart): o cartão só entra quando existirem.
- Pagamento automático por Pix (via banco): o dono paga à mão.
- Recompensa por convidar, ou comissão em vários níveis.
- Página pública com a Loja inteira, ou pedido de entrada na Escola pela página pública.

## O que seria um fracasso mesmo funcionando

- Expor o codinome do membro na página pública, ou o CPF e a chave Pix a qualquer outra pessoa que não o próprio membro e a administração.
- Mostrar números que não batem com o que a Shopee informa, ou um saldo que o membro não consegue entender.
- Parecer spam: o link leva a uma página bonita da Escola, não a um encurtador anônimo.

## Restrições

- Next.js 16.4 (App Router), React 19, Tailwind 4, Supabase (Postgres + RLS), Vercel (região `gru1`). Tarefas agendadas seguem o padrão de `jobs/avisos-loja.ts` + `vercel.json` (`schedules` com `schedule/v1beta`).
- **Credenciais da Shopee** (App ID e chave secreta da Open API de Afiliados) são pedidas pelo dono no portal de afiliados e postas por ele na Vercel. O app só lê as variáveis `SHOPEE_APP_ID` e `SHOPEE_SECRET`. Ninguém além do dono mexe nelas.
- **API da Shopee** (GraphQL, `https://open-api.affiliate.shopee.com.br/graphql`, assinatura SHA256 com App ID, timestamp, corpo e chave). Os nomes de campos abaixo vêm de fontes de terceiros. Quem construir confirma cada um na documentação oficial do portal assim que o dono tiver acesso, e isola a API num único módulo testado com respostas de exemplo.
  - `generateShortLink(input: { originUrl, subIds })` → `shortLink`. Até 5 `subIds`; usar só letras e números.
  - `conversionReport(purchaseTimeStart, purchaseTimeEnd, limit ≤ 500, scrollId)`: cada conversão tem `conversionId`, `purchaseTime`, `utmContent` (os subIds), `netCommission`, `orders[]` com `orderId` e `orderStatus` (`UNPAID`, `PENDING`, `COMPLETED`, `CANCELLED`) e `items[]` com `itemId`, `itemTotalCommission`, `refundAmount`, `fraudStatus` (`UNVERIFIED`, `VERIFIED`, `FRAUD`). O `scrollId` vale 30 segundos e uma vez só.
  - A Shopee não informa cliques: o app conta os seus.
- Imposto: pagar comissão a pessoa física tem efeito fiscal; o dono confirma com o contador. Por isso o app guarda nome completo e CPF.
- Lei de proteção de dados: finalidade declarada, acesso restrito, correção pelo próprio membro, exportação em "exportar meus dados" (`lib/perfil/exportar.ts`), prazo de guarda e exclusão.

## Abordagens consideradas (quando a comissão do membro vira "liberada")

1. **Quando a Shopee marca o pedido como concluído (escolhida pelo dono).** Automático pela busca diária; o membro vê o dinheiro mais cedo. Risco: a Shopee pode estornar ou barrar depois, e a Escola já pagou. Resolvido com desconto no saldo (ver Dinheiro).
2. Quando a Shopee valida a venda (relatório de validadas, por um número que o dono cola por mês). Nunca paga o que não recebeu, mas exige um passo manual e o membro espera mais.
3. Concluído mais 30 dias de espera. Automático, mas o prazo é um palpite e o risco não some.

## Como funciona

### Entrada no programa (tela formal)

- Pode entrar quem completou o rito e não está suspenso.
- Tela "Cadastro de afiliado", com visual sóbrio: letra simples, sem ilustração, sem maiúsculas espaçadas, cartão claro e direto, como um formulário de banco, nas cores da Escola. Campos:
  - nome completo;
  - CPF, conferido pelos dígitos verificadores;
  - chave Pix com o tipo (CPF, e-mail, telefone, aleatória), com o aviso "a chave precisa estar no seu nome".
- Duas caixas obrigatórias: aceitar os Termos do Programa (link para a página) e autorizar a guarda dos dados para pagar comissões e cumprir obrigações fiscais.
- Texto ao pé: quem vê os dados (só a administração), onde corrigir (Perfil › Afiliado) e que dá para sair a qualquer momento.
- **Termos do Programa**: página própria, em linguagem de contrato. Têm versão; o app guarda a versão e a data aceitas por cada pessoa. Termos novos exigem novo aceite antes de gerar links. O texto é escrito por quem construir (porcentagem e mínimo vigentes, quando a comissão é liberada e paga, descontos por estorno, práticas proibidas como spam, compra de avaliações e se passar pela Escola, saída do programa, dados guardados), e o dono revisa antes de abrir o programa.
- Cada afiliado recebe um código aleatório, só letras e números, que não revela quem é.

### Aba Afiliados (membro)

Segue o mockup: topo "Programa de Afiliados" com a ilustração, os três ícones (Divulgue nossos produtos · Receba comissões · Fortaleça a Escola), o botão "Tornar-se afiliado" (que, depois do cadastro, vira o saldo: liberado e a confirmar), o cartão "Como funciona", a seção "Produtos disponíveis para afiliação" e o cartão "Meus resultados" com o texto "Acompanhe seus cliques, vendas e comissões" (sem "em tempo real": as vendas chegam uma vez por dia).

- A aba entra na barra de baixo como sexto item, depois de Loja, só quando o programa está aberto (ver Abertura). Precisa caber em 320px.
- **Produtos disponíveis:** só o cartão "Produtos físicos" por enquanto. Ele abre a lista dos produtos publicados na Loja, cada um com "Copiar link" e "Compartilhar" (no celular, o compartilhamento do sistema). O link curto da Shopee do membro para aquele produto é gerado na primeira vez e guardado. Se a Shopee falhar, a mensagem diz que não foi possível gerar o link agora.
- **Meus resultados:**
  - cliques por produto;
  - vendas (data, produto, valor da comissão do membro, estado: a confirmar, liberada, cancelada, paga);
  - descontos com o motivo;
  - saldo liberado e a confirmar;
  - pagamentos recebidos.
- **Como funciona:** resumo em linguagem simples e link para os Termos.
- As ilustrações saem do mockup, como nas outras páginas (`scripts/gerar-arte.mjs`).

### Página pública do link

- Endereço do app, com o código do afiliado e o produto. Aberta a qualquer pessoa, mostra só aquele produto:
  - logo e nome da Escola;
  - foto, nome e descrição do produto;
  - botão "Ver na Shopee";
  - "Recomendado por um membro da Escola de Anúbis.";
  - "Escola fechada, por convite.".
- Não mostra o codinome. Não tem pedido de entrada.
- A prévia no WhatsApp e nas redes mostra a foto do produto e o nome da Escola.
- "Ver na Shopee" leva ao link curto do membro. Se o afiliado saiu, está suspenso ou o link não pôde ser gerado, leva ao link normal do produto da Escola (a venda não é creditada a ninguém).
- Produto que saiu da Loja: a página mostra a Escola e "Este produto não está mais disponível".
- **Clique:** uma visita à página pública. Não contam robôs de prévia de link (WhatsApp, Facebook, Telegram, X e outros conhecidos), nem repetições do mesmo visitante no mesmo link no mesmo dia. Para isso, guarda-se só um resumo irreversível do visitante, nunca o IP.

### Vendas (busca diária)

- Uma tarefa agendada por dia, de madrugada no horário de Brasília, busca o relatório de conversões dos últimos 90 dias. A janela é longa para pegar mudanças de estado dos pedidos antigos.
- Cada item de pedido vira um lançamento identificado por conversão, pedido e item. Ele é atualizado a cada busca, nunca duplicado.
- O afiliado e o produto do link saem do `utmContent`. Conversões sem código de afiliado (vendas pelos links normais da Escola) são ignoradas.
- **Todos os itens da conversão contam**, mesmo os que não são o produto do link: a Shopee paga à Escola por tudo o que a pessoa comprou depois do clique, e o membro recebe a parte dele de tudo isso (combinado com o dono). Em "Meus resultados" cada venda mostra o item comprado e, quando for outro, "pelo link de <produto>".
- **Comissão do membro** = porcentagem vigente × comissão que a Shopee paga à Escola por aquele item (descontada a taxa de MCN, se houver). A porcentagem fica fixada no lançamento quando a venda aparece pela primeira vez; mudar a porcentagem no admin só vale para vendas novas.
- Estados:
  - `UNPAID` e `PENDING` → a confirmar;
  - `COMPLETED` sem fraude → liberada;
  - `CANCELLED` ou `FRAUD` → cancelada.
  - Uma compra pelo próprio link conta como venda normal.
- **Estorno depois de liberada ou paga** (cancelamento, fraude ou reembolso parcial informado pela Shopee): entra um desconto no saldo, do valor perdido, com o motivo. O saldo pode ficar negativo; as próximas comissões cobrem.
- O registro de cada busca (início, fim, quantas conversões, erro) fica visível no admin.

### Dinheiro e pagamentos

- Valores em centavos.
- Padrões no admin: 50% e mínimo de R$ 50. O dono ajusta os dois.
- Uma vez por mês, sem o membro pedir: a tela "Pagamentos" do admin lista quem tem saldo liberado igual ou acima do mínimo, com nome completo, CPF mascarado (com "mostrar"), chave Pix e valor. O dono paga pelo banco e clica "Marcar como pago". O pagamento cobre os lançamentos liberados até ali, e o membro recebe um aviso no app (novo tipo de aviso, `afiliados`).
- Saldo negativo não entra na lista.

### Saída, suspensão e dados

- O membro sai quando quiser, em Perfil › Afiliado. Os links passam a levar ao link normal da Escola. O que estava a confirmar continua sendo acompanhado. O saldo liberado entra no pagamento seguinte, mesmo abaixo do mínimo.
- Membro suspenso: não acumula vendas novas (os links dele levam ao link normal da Escola) e fica fora da lista de pagamentos enquanto estiver suspenso. O saldo é mantido.
- Nome, CPF e chave Pix: só o próprio membro e os administradores leem (RLS). O membro corrige pelo Perfil, e a correção vale para pagamentos futuros. Entram em "exportar meus dados".
- Depois que a pessoa sai do programa e recebe o último pagamento, nome, CPF e chave Pix ficam guardados por 5 anos (prazo fiscal, que o dono confirma com o contador) e depois são apagados pela tarefa diária. Os lançamentos ficam, sem esses dados.

- **Vendas depois da saída ou da suspensão** (decisão de quem escreveu, pelo espírito do combinado): conta a hora da compra (`purchaseTime`). Compras feitas antes da saída continuam sendo acompanhadas e creditadas; compras depois da saída não são creditadas. Para a suspensão vale o mesmo: o app guarda o histórico de suspensões dos afiliados (início e fim), porque `profiles.suspenso` é só sim ou não. Quem sai e volta mantém o mesmo código e os mesmos links, que voltam a creditar a partir da nova entrada.
- **Conta apagada** (decisão de quem escreveu): apagar a conta não apaga os dados fiscais nem os lançamentos. Eles ficam ligados ao afiliado, não ao perfil, e perdem só a ligação com a conta. O saldo liberado que ainda não foi pago entra no pagamento seguinte, para a chave Pix guardada, mesmo abaixo do mínimo. O que estava a confirmar continua sendo acompanhado até se resolver. O prazo de 5 anos conta a partir do último pagamento. A tela de apagar a conta avisa isso antes de confirmar.

### Admin

Uma seção "Afiliados" no painel, com:

- configurações (porcentagem e mínimo);
- estado da integração: credenciais presentes, botão "Testar conexão" e última busca;
- afiliados (codinome, data de entrada, saldo, cliques, vendas);
- Pagamentos;
- o botão de abrir ou fechar o programa.

### Abertura

O programa só aparece para os membros (aba, cartões, rotas) quando três coisas são verdade:
1. as credenciais estão na Vercel;
2. o teste de conexão gerou um link com sucesso;
3. o dono clicou "Abrir o programa" no admin.

Antes disso, as rotas do membro respondem como página inexistente. O dono pode fechar o programa de novo (decisão de quem escreveu sobre o que acontece então):
- ninguém novo entra e ninguém gera link novo;
- os links públicos continuam abrindo e levam ao link normal da Escola;
- compras feitas a partir daí não são creditadas;
- quem já é afiliado continua vendo a aba com "Meus resultados", o saldo, os pagamentos e Perfil › Afiliado (corrigir dados e sair);
- a busca diária e os pagamentos mensais continuam até os saldos se resolverem.

## Deixado para quem construir

- Nomes exatos de tabelas, rotas e componentes.
- Formato do código do afiliado e do endereço público.
- Horário exato da busca diária.
- A lista de robôs de prévia.
- O texto dos Termos (para o dono revisar).
- A confirmação dos campos da API da Shopee na documentação oficial.
- A forma de resolver o endereço do produto na Shopee a partir do link curto já cadastrado na Loja.
