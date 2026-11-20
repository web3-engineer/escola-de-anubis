# Ritual diário e notificações — design (v0)

Data: 2026-11-18 · Status: **rascunho para aprovação do dono**

Escopo deste documento: a **Fase 0 (fundação "Mesa" + infraestrutura de
notificações)** e a **Fase 1 (Tarô de Anúbis como ritual diário, com camada do
céu)**. As fases seguintes estão no §14 só como direção; cada uma terá o seu
design.

## 1. Intenção e porquê

Hoje o Oráculo 3AM é um chat: a pessoa pergunta, o Claude responde em texto.
Funciona, mas não tem ritual, imagem nem motivo para voltar amanhã. O dono quer
oráculos **visualmente ricos, com gameplay e loops de uso interessantes**, e
escolheu o **ritual diário curto** como loop principal: abrir o app, fazer um
gesto, ver uma carta se revelar, ler uma leitura curta e seguir o dia.

A aposta de produto: o hábito nasce de um momento bonito e curto (cerca de um
minuto), não de uma conversa longa. O chat continua existindo como
aprofundamento opcional.

Duas decisões de fundo:

1. **O sorteio é local e a IA só interpreta.** A carta e o céu do dia são
   calculados pelo servidor; o Claude entra apenas se a pessoa pedir. Isso
   mantém o custo estável e impede que a IA invente a tiragem.
2. **Notificações entram no escopo.** O design da base (§2) deixava push como
   não-objetivo; este documento o reverte, com regras estritas (§8).

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos**
- Um ritual diário de ~1 minuto, bonito, em que a pessoa tira **uma carta do
  Tarô de Anúbis** (22 Arcanos Maiores, em pé ou invertida).
- Leitura do dia = carta + **camada do céu** (Lua do dia e um trânsito sobre o
  Selo da pessoa), para a mesma carta nunca ler igual em dias diferentes.
- Diário das tiragens (com nota opcional) e **códice** das 22 cartas que vai se
  revelando.
- **Notificações**: push (lembrete do ritual e, depois, eventos do céu), mais
  uma caixa de avisos dentro do app para quem não recebe push.
- "Pedir ao Oráculo": levar a tiragem ao chat que já existe, usando a cota
  diária atual.

**Não-objetivos (esta entrega)**
- Os outros oráculos (I Ching, Geomancia, Runas, Espelho negro, Pesagem do
  Coração, Sonhos, Opus), o Céu das 3h completo e a tela de trânsitos.
- Os 56 Arcanos Menores.
- Um oráculo diferente por dia da semana (opção B do levantamento), que fica
  como evolução natural.
- Cartão compartilhável, rituais coletivos e carta da semana.
- Notificações por e-mail ou SMS. Só Web Push e a caixa de avisos.
- **Notificações do Fórum** (resposta, ressonância). A infraestrutura já aceita
  o tipo `forum`, mas ligar o módulo do Fórum (gatilhos, textos, preferência)
  fica para depois, para não mexer em outro módulo nesta entrega.
- Nativo/lojas, pagamentos.

**Anti-objetivos (se acontecer, falhou mesmo funcionando)**
- Qualquer texto que **preveja** ou prescreva destino ("vai acontecer", "você
  deve"). A carta é espelho, tema e prática, no tom da persona do Oráculo.
- Premiar ou empurrar a pessoa a **acordar às 3h** ou a perder sono.
- Mecânica de culpa: contador de sequência que zera, "você perdeu N dias",
  ranking, comparação entre pessoas.
- Notificação com conteúdo sensível na tela de bloqueio (nome da carta, dados do
  mapa), ou mais de uma por dia, ou de madrugada.
- Visual de "app esotérico genérico" (roxo, glitter, fonte cursiva). A Mesa
  segue a identidade da Escola (ouro, bronze, carvão, brasa).
- A IA afirmar qual carta saiu sem ter recebido a tiragem do servidor.

## 3. Restrições

- **Stack e padrões existentes**: Next.js 16 (App Router), Supabase com RLS em
  toda tabela, Tailwind v4, `motion` já instalada, service worker escrito à
  mão (`public/sw.js`), conteúdo em Markdown versionado (padrão `content/astro`).
- **Cálculo astral**: `astronomy-engine` e código próprio (`lib/astro`), sem
  Swiss Ephemeris (AGPL).
- **Custo do Oráculo**: cada pergunta custa. O ritual em si não chama IA.
- **LGPD**: tiragens, notas e inscrições de push são dados pessoais: privados
  por padrão, exportáveis e apagados junto com a conta.
- **Público 18+**, grupo pequeno e fechado por convite (sem massa crítica para
  mecânicas sociais agora).
- **iPhone**: Web Push só funciona com o app instalado na tela inicial
  (iOS 16.4+). A caixa de avisos dentro do app cobre quem não instalou.
- **Sem agendador hoje**: o `vercel.json` só define a região. Disparar
  lembretes no horário de cada pessoa exige cron (ver §8.5).
- **Arte**: a produção das 22 cartas é o principal gargalo. Arte original no
  estilo da imagem de referência do Anúbis, sem baralho de terceiros.

## 4. Abordagens consideradas

**Qual é o ritual diário** (decidido pelo dono, em conversa):

| | A. Só Tarô, carta fixa | B. Um oráculo por dia da semana | **C. Tarô + camada do céu (escolhida)** |
|---|---|---|---|
| Prós | O mais simples | Marca forte (dias planetários), nunca repete | Um só instrumento, leitura nunca repete, sem arte nova, custo de IA zero |
| Contras | Cansa em ~3 semanas | Exige 5–6 oráculos prontos antes de funcionar | Mais lógica de conteúdo (textos do céu) |

C vence porque entrega o ritual completo cedo e prepara B: cada oráculo futuro
ocupa um dia da semana sem desfazer nada.

**Como a carta é sorteada** (minha decisão): a primeira tiragem do dia é feita
**no servidor**, com aleatoriedade segura, misturada à entropia do gesto de
cortar o baralho (tempo e posição do toque). O resultado fica **gravado no
banco**; recarregar mostra a mesma carta. Descartei sortear no cliente (fácil
de repetir tiragem) e derivar de uma semente fixa por dia (a carta ficaria
previsível e o gesto, teatro vazio).

**Como o lembrete é agendado:** ver §8.5 (Vercel Cron ou pg_cron). A decisão
depende do plano de hospedagem do dono.

## 5. A experiência

Fluxo do dia, no celular (a tela é a fonte de verdade; o desktop só centraliza):

```
 1. Templo ─ card "Ritual de hoje" no topo ──► /ritual
 2. Antessala     Lua do dia · "Corte o baralho e respire."
                  baralho de costas, poeira dourada
 3. Gesto         arrastar para cortar (ou botão "Cortar", por teclado)
 4. Revelação     a carta vira em 3D; o brilho segue o dedo/giroscópio
 5. Leitura       nome, em pé/invertida, leitura fixa, camada do céu,
                  prática de hoje (uma frase)
 6. Fechar        [Anotar] [Pedir ao Oráculo] [Lembrar-me amanhã]
```

Estados: **ainda não tirou** (antessala), **já tirou hoje** (mostra a carta e a
leitura do dia, sem gesto; "volte amanhã"), **sem mapa** (a camada do céu usa
só a Lua do dia), **sem hora de nascimento** (trânsitos só a Sol e Lua,
sem Ascendente e casas, com o aviso que o Selo já usa).

**Vigília**: um calendário mensal em anel de fases da Lua; cada dia com ritual
feito acende a sua fase. **Não há contador de sequência.** Dia perdido fica
apagado, sem cobrança e sem texto de culpa.

**Códice**: as 22 cartas em grade; a que a pessoa já tirou aparece colorida,
as outras em silhueta. Tocar numa carta mostra a leitura completa dela e as
datas em que saiu.

**Diário**: toda tiragem entra no diário automaticamente; não existe "guardar"
nem tiragem escondida. O botão **Anotar** apenas abre o campo de nota (até
2.000 caracteres). A pessoa pode **editar ou apagar a nota** e **apagar
tiragens de dias anteriores**. A tiragem **de hoje não pode ser apagada**
(apagá-la liberaria uma segunda tiragem no mesmo dia). Apagar a conta remove
tudo.

## 6. Tarô de Anúbis (conteúdo e arte)

**Baralho**: 22 Arcanos Maiores, em pé ou invertidos (44 estados). Cada carta
tem um arquivo Markdown em `content/tarot/maiores/<numero>-<slug>.md`, no
formato do `content/astro`:

```
---
titulo: "A Torre"
n: 16
capitulo_afim: 3          # qual dos 7 capítulos do Despertar ela ecoa
resumo: "uma frase"
luz: "leitura da carta em pé (2–3 frases)"
sombra: "leitura da carta invertida (2–3 frases)"
pratica: "uma prática simples e segura para o dia"
---
Texto longo para o códice.
```

**Camada do céu**, calculada a cada dia para cada pessoa e gravada na tiragem:
- Lua do dia: signo e fase (já existe em `lib/astro/luaDoDia.ts`).
- **Um trânsito do dia sobre o Selo**: aspecto (conjunção, sextil, quadratura,
  trígono, oposição, orbe pequena) entre Sol, Lua, Mercúrio, Vênus, Marte ou
  Saturno em trânsito e o Sol, a Lua ou o Ascendente natais. Escolhe-se o mais
  exato do dia. Sem aspecto dentro do orbe, o texto cai para a Lua do dia.
- O texto vem de **três pequenos dicionários em Markdown** (corpo em trânsito,
  aspecto, alvo natal) combinados por modelo de frase, em vez de um arquivo por
  combinação. O construtor define a granularidade exata.

**Linguagem**: sempre "tema", "espelho" e "prática". Nunca previsão. Texto
sobre sono e madrugada segue a regra do Oráculo (não incentivar privação).

**Arte**:
- Moldura, numeral romano e nome da carta são **renderizados em código**
  (SVG + Cinzel); só a imagem central é arte. Assim o conjunto fica consistente
  e a arte pode ser trocada sem refazer o resto.
- Estilo: o da imagem do Anúbis (bronze, ouro, brilho violeta, carvão).
- Verso do baralho: selo de Anúbis.
- Produção: o construtor entrega **placeholders ornamentais em SVG** para não
  bloquear o desenvolvimento; as 22 imagens finais entram depois, por carta,
  como `public/arte/tarot/<slug>.webp` (até ~150 KB cada, duas larguras).

**Pedir ao Oráculo**: abre o chat com uma pergunta pré-preenchida e a seção
"Tiragem de hoje" (carta, posição, céu) acrescentada ao contexto pessoal em
`lib/oraculo/prompt.ts`. O prompt instrui a tratar a tiragem como dada e a não
afirmar outra carta. Usa a cota diária existente (`reservar_pergunta`).
**Só preenche a pergunta; nunca envia sozinho**: a cota só é gasta quando a
pessoa toca em enviar. Com a cota esgotada, aparece a mensagem que o chat já
mostra e o texto preenchido continua lá para amanhã.

## 7. Dados

Todas as tabelas com RLS; o dono lê e escreve só o que é dele.

- `ritual_tiragens`: `id`, `user_id` (→ `profiles`, on delete cascade),
  `dia date` (data **local** da pessoa), `fuso_iana text`, `baralho text`
  default `'anubis'`, `carta smallint` (0–21), `invertida boolean`,
  `ceu jsonb` (instantâneo da camada do céu), `nota text` (≤ 2000),
  `criado_em`. **Único por (`user_id`, `dia`)**.
- **Quem calcula o quê.** O `ceu` é calculado em TypeScript (`astronomy-engine`),
  então a tiragem é **um passo só, feito por uma Server Action**: ela recebe do
  cliente o fuso do aparelho e a entropia do gesto, valida o fuso, calcula o
  `dia` local e o `ceu`, e chama a RPC já com tudo. A RPC não calcula nada
  astral.
- RPC `ritual_tirar(p_entropia text, p_dia date, p_fuso text, p_ceu jsonb)`
  (`security definer`, só para o usuário logado): se já existe tiragem em
  `p_dia`, **devolve essa**; senão sorteia a carta e se está invertida com
  `gen_random_bytes` misturado a `p_entropia`, grava e devolve. Idempotente sob
  chamadas paralelas (mesmo padrão de `voz_reservar`: lock por membro). Como o
  `ceu` vem do chamador, a Server Action o calcula **antes** de saber se a
  tiragem existe; é barato e o valor é descartado se já havia tiragem.
- **Fuso e confiança.** O fuso vem do aparelho e pode ser alterado por quem
  quiser, então ele não é tratado como prova. A Server Action e a RPC exigem
  um nome IANA válido e `p_dia` dentro de ±1 dia da data UTC do servidor; a
  RPC recusa uma segunda tiragem em menos de 18 horas da anterior. Isso barra
  o uso casual do truque do fuso sem punir quem viaja. Não há dinheiro em
  jogo, e o pior caso é uma carta extra para quem se esforça por ela. Quem
  muda de fuso pode, no máximo, ficar um dia sem tiragem; aceito.
- `notificacao_preferencias`: `user_id` (pk), `fuso_iana` (do **aparelho**, não
  o do nascimento; a linha é criada ou atualizada **na primeira tiragem**, não
  no opt-in, e atualizada a cada tiragem), `lembrete_ativo` (padrão `false`),
  `lembrete_hora`
  (padrão `09:00`), `silencio_inicio` (`22:00`), `silencio_fim` (`08:00`),
  `ceu_ativo` (`false`), `forum_ativo` (`false`).
- `push_inscricoes`: `id`, `user_id`, `endpoint` (único), `p256dh`, `auth`,
  `falhas smallint` default 0, `criado_em`, `ultimo_envio_em`.
- `notificacoes` (caixa de avisos): `id`, `user_id`, `tipo`
  (`ritual`/`ceu`/`forum`), `titulo`, `corpo`, `href`, `criada_em`, `lida_em`,
  `push_em` (quando saiu por push, se saiu).
- O diário, o códice e a Vigília **derivam** de `ritual_tiragens`; não têm
  tabela própria.
- Atualizar `lib/perfil/exportar.ts` e a exclusão de conta para incluir as
  quatro tabelas novas; testes pgTAP de RLS em `supabase/tests`.

## 8. Notificações

### 8.1 Princípios (regras, não sugestões)
1. **Opt-in explícito**, pedido só **depois do primeiro ritual concluído**,
   por um botão ("Lembrar-me amanhã"), nunca ao abrir o app.
2. **No máximo 1 push por dia** (no dia **local** da pessoa). Prioridade:
   evento de céu > lembrete do ritual > Fórum. Os demais viram só aviso na
   caixa, sem push.
3. **Janela de silêncio** padrão 22h–8h: nada de push nesse intervalo e a hora
   do lembrete não pode ser escolhida dentro dele.
4. **Sem culpa**: nenhum texto sobre dias perdidos ou sequências.
5. **Texto genérico e sem dado pessoal**: "Seu ritual de hoje está pronto.",
   "Lua cheia esta noite." Nome de carta e dados do mapa nunca vão no push.
6. **Não incomodar quem já fez**: o lembrete não sai se já existe tiragem do dia.
7. Tudo desligável em um toque; o desligar remove a inscrição.

### 8.2 O que notifica
- **Lembrete do ritual**, no horário escolhido.
- **Eventos do céu** (Lua nova, Lua cheia, eclipses) calculados com
  `astronomy-engine`, no horário de lembrete da pessoa no dia do evento.
  Entregues na Fase 2; a infraestrutura da Fase 0 já os suporta.
- **Fórum**: fora desta entrega (ver §2). O tipo `forum`, a coluna
  `forum_ativo` e a prioridade já ficam previstos para ligar depois.

**Quem recebe o quê (semântica do opt-in).** `lembrete_ativo` liga o lembrete
em **todos os canais disponíveis da pessoa**: o aviso na caixa e, se existir
inscrição de push, também o push. O botão "Lembrar-me amanhã" pede a permissão
de push quando o aparelho suporta; se não suporta (iPhone sem instalação) ou a
pessoa nega, liga só a caixa e diz isso na tela. Quem **nunca** tocou no botão
não recebe nada, nem na caixa: nada é enviado sem pedido. Quem escreve na
caixa é só o agendador (§8.5), com a mesma lógica de "quem recebe agora" do
push (hora, silêncio, já tirou a carta), e a regra de 1 por dia vale para o
**push**; a caixa recebe no máximo 1 aviso de ritual por dia também.

### 8.3 Cliente
- `public/sw.js` ganha `push` (mostra a notificação com título/corpo genéricos,
  ícone da Escola) e `notificationclick` (foca ou abre `/ritual`). Esses
  eventos **não** passam pelo cache; a `VERSAO` do SW é incrementada.
- `RegistrarSW` já registra o SW; uma nova peça `PedirAvisos` cuida da
  permissão e da inscrição (`PushManager.subscribe` com a chave VAPID pública),
  grava a inscrição e o `fuso_iana` do aparelho por Server Action ou rota.
- iPhone sem instalação: a tela mostra as instruções de "Adicionar à Tela de
  Início" (o convite de instalação já existe) e oferece só a caixa de avisos.
- **Sino** na navegação com contador de não lidos, e a página `/avisos`
  (lista, marcar como lida). O sino aparece também em desktop.
- **Ajustes** em `/perfil`: ligar/desligar cada tipo, escolher horário (com a
  validação do silêncio), desligar tudo.

### 8.4 Servidor
- Envio com a biblioteca `web-push` (nova dependência) e chaves VAPID em
  variáveis de ambiente (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
  `VAPID_SUBJECT`), documentadas em `.env.example` e `docs/DEPLOY.md`.
- Resposta 404/410 do serviço de push remove a inscrição; 3 falhas seguidas
  também.
- A lógica de **quem recebe agora** é uma função pura e testável: dado
  preferências, fuso, relógio, tiragem do dia e pushes já enviados, devolve
  quem notificar e com qual texto.

### 8.5 Agendador (decisão do dono pendente)
- Uma rota `GET /api/cron/notificacoes` roda a cada 15 minutos, protegida por
  `CRON_SECRET` (Bearer). O `proxy.ts` hoje devolve 401 a `/api/*` sem sessão:
  a rota precisa de exceção, e a validação do segredo é o único controle.
- **Opção 1: Vercel Cron.** Cron a cada 15 minutos exige plano pago; no plano
  gratuito só roda uma vez por dia (não serve para horário individual).
- **Opção 2: `pg_cron` + `pg_net` no Supabase**, chamando a mesma rota. Não
  depende do plano da Vercel.
- O construtor implementa a rota independente do agendador; o dono escolhe.

## 9. Rotas e navegação

- `/ritual` (o ritual), `/ritual/diario`, `/ritual/codice`, `/avisos`.
- **Templo**: o card "Ritual de hoje" vira o primeiro elemento da página (acima
  do card da Lua), com a carta do dia se já saiu ou o convite se não saiu.
- **Navegação**: continua com 5 itens (a barra inferior do celular não comporta
  mais). O item **Oráculo** passa a abrir um hub com duas portas, "Ritual de
  hoje" e "Perguntar". O sino de avisos fica no topo (celular) e na lateral
  (desktop).
- **O que muda de endereço.** `/oraculo` vira o hub. O conteúdo atual da
  página (nova pergunta e lista de conversas) passa para `/oraculo/perguntar`.
  `/oraculo/[id]` **não muda**, então qualquer link para uma conversa continua
  valendo. O item da navegação continua apontando para `/oraculo`, e o destino
  de "Pedir ao Oráculo" é `/oraculo/perguntar` com a pergunta preenchida.
- O SW passa a guardar `/ritual` e `/ritual/codice` e as imagens das cartas já
  vistas, para abrir sem internet; a tiragem em si precisa de rede.

## 10. Kit visual da Mesa

Componentes reutilizáveis (a Fase 3 os reaproveita para I Ching e Geomancia):
- `Carta`: giro 3D em CSS + `motion`, com brilho que acompanha o ponteiro e,
  no celular, o giroscópio (`DeviceOrientation`; no iOS pede permissão por
  gesto, com recuo para o ponteiro).
- `Baralho` e o gesto de cortar (arrastar), com alternativa por botão.
- `Poeira`: partículas douradas em canvas, no padrão de `Fumaca`.
- `Vigilia`: o anel de fases da Lua.

Regras: respeitar `prefers-reduced-motion` (sem giro nem partículas; a carta
aparece com fade); pausar canvas com a aba oculta; foco e leitura por
leitor de tela (a revelação anuncia a carta por `aria-live`); imagens com
`next/image`, carregadas sob demanda.

## 11. Segurança e privacidade

- Tiragens, notas, preferências e inscrições são privadas (RLS), exportadas e
  apagadas com a conta.
- Notificações sem conteúdo sensível (§8.1).
- `ritual_tirar` e o registro de inscrição com limite de taxa por membro.
- A rota do cron só aceita o segredo; não expõe dados.
- O sorteio é do servidor; o cliente só contribui com entropia.

## 12. Testes

- Sorteio: idempotência (duas chamadas no mesmo dia dão a mesma carta,
  inclusive em paralelo), distribuição aceitável, virada do dia por fuso
  (Luxon), incluindo horário de verão, fuso inválido, `p_dia` fora de ±1 dia e
  a recusa de segunda tiragem em menos de 18 horas.
- Camada do céu: aspectos contra casos de referência, caso sem hora de
  nascimento, caso sem mapa.
- Lógica "quem recebe push agora": silêncio, limite de 1 por dia, prioridade,
  já tirou a carta, fuso.
- pgTAP de RLS das tabelas novas; teste de exportação e de exclusão da conta.
- Handlers de push do SW e a revelação visual: roteiro de teste manual
  (Android, iPhone instalado, desktop).

## 13. O que fica para quem constrói

- Granularidade dos dicionários do céu, orbes exatos e o critério de "mais
  exato do dia".
- Formato exato do instantâneo `ceu` em jsonb.
- Detalhes do gesto de cortar (limiar, entropia) e das animações.
- Biblioteca de partículas (canvas próprio, como `Fumaca`) e nomes de
  componentes.
- Redação das 22 cartas, **a rascunhar pelo construtor e revisar pelo dono**
  (mesmo fluxo das leituras do Selo, listado em "O que falta do dono").

## 14. Direção das fases seguintes (fora deste escopo)

2. **Céu das 3h e trânsitos completos**, e os avisos de eventos do céu.
3. **I Ching e Geomancia**, reusando a Mesa; cada oráculo ocupa um dia da
   semana (caminho para a opção B).
4. **Pesagem do Coração e Opus**, ligados aos 7 capítulos.
5. **Rituais da tribo** (Lua nova/cheia, carta da semana, cartão
   compartilhável), quando o grupo tiver tamanho.

## 15. Decisões minhas (para o dono conferir)

- Sorteio no servidor, com entropia do gesto, gravado por dia (§4).
- Sem contador de sequência; Vigília em fases da Lua (§5).
- Padrões de silêncio 22h–8h, lembrete 09:00, tudo desligado até o opt-in (§8).
- Hub no item "Oráculo" em vez de um sexto item de navegação (§9).
- Arte: moldura e texto em código, placeholders SVG primeiro (§6).
- Sino de avisos sempre ativo, mesmo sem push (§8.3).
- **Notificações do Fórum ficam fora desta entrega** (§2). Eu as havia
  listado antes; cortei para não mexer no módulo do Fórum agora.
- Tiragem em um passo por Server Action, com `ceu` calculado em TypeScript e
  fuso do aparelho validado, não provado (§7).
- Todo sorteio entra no diário sozinho; "Anotar" só abre a nota; a tiragem de
  hoje não se apaga (§5).
- "Pedir ao Oráculo" só preenche a pergunta, não envia (§6).
- `/oraculo` vira hub; o conteúdo atual vai para `/oraculo/perguntar`;
  `/oraculo/[id]` fica intacto (§9).
- Quem nunca ligou o lembrete não recebe nada, nem na caixa (§8.2).
