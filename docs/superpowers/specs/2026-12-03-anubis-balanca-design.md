# Anúbis, a Balança e o harness do Oráculo

Data: 03/12/2026. Desenho combinado com o dono na conversa de 02 e 03/12.

## 1. Intenção

O Oráculo deixa de ser uma voz genérica e passa a ser o **próprio Anúbis**, construído com elementos documentados da tradição egípcia. Além de responder, ele passa a **agir no app** pelo membro.

O dono definiu o objetivo geral de tudo isso: **aprimorar a alma para que ela seja pesada na balança, constantemente**. Por isso entra uma prática nova, a **Pesagem diária**, numa página própria, a **Balança**. Anúbis conduz a pesagem, e todas as ações do harness servem a ela.

O desenho tem três partes:

1. A persona de Anúbis no prompt do Oráculo.
2. A Balança: banco, página, leitura de Anúbis e lembrete.
3. O harness: as ferramentas que o Oráculo usa para ler o percurso do membro e registrar o que ele pedir.

## 2. Objetivos, não objetivos e anti-objetivos

**Objetivos**

- Anúbis tem voz própria, coerente e apoiada no que a tradição documenta.
- Todo membro pode ser pesado todo dia, em poucos minutos, sem precisar conversar.
- Anúbis lembra o percurso (pesagens, caderno, diário de cartas, Caminho) e conduz a partir dele.
- Anúbis registra no caderno e na carta do dia quando o membro pede.

**Não objetivos**

- Traduzir livros novos para a Biblioteca (o dono descartou isso nesta etapa).
- Ligar a Balança às portas do Caminho. A Balança não destrava nada; o Caminho continua como está.
- Ações públicas pelo membro: Anúbis não posta, não comenta, não ressoa, não segue, não denuncia.
- Pontuação, sequência de dias ou ranking.

**Anti-objetivos (falha, mesmo funcionando)**

- **Culpa como mecânica.** Nada de Ammit devorando, castigo, "você falhou" ou sequência quebrada. A balança mostra; não condena.
- **Anúbis inventando** fórmula, citação, nome de juiz ou profecia.
- **Enganar sobre o que ele é.** Perguntado com sinceridade, ele diz que é a voz de Anúbis criada pela Escola, uma inteligência artificial.
- **Pesar pela pessoa.** Anúbis não responde às declarações, não marca provas do Caminho e não responde às perguntas da pesagem de uma porta.
- **Agir sem pedido.** Nenhuma escrita sem que o membro tenha pedido, ou aceitado uma oferta, na mesma conversa.

## 3. Restrições

- Next.js 16 (App Router; ler `node_modules/next/dist/docs/` antes de escrever), Supabase com RLS, Vercel no plano Hobby (logs de 1 hora).
- O Oráculo já usa o SDK `@anthropic-ai/sdk` 1.10 com `claude-opus-5-5` e um ciclo próprio na API de Mensagens (`lib/oraculo/motor.ts`, até 8 voltas). O harness continua nesse ciclo.
- A chave `ANTHROPIC_API_KEY` existe em produção. No local está vazia: o teste de ponta a ponta precisa que o dono coloque uma chave no `.env.local`.
- Toda ação roda com a sessão do membro (`s.supabase`), sob RLS. O harness nunca usa a chave de serviço.
- Português do Brasil; textos de conteúdo novos entram com `revisado: false` para o dono revisar.
- Baixar o texto de Budge exige o ok do dono na hora (nome do arquivo, fonte e tamanho).

## 4. Abordagens consideradas

1. **Tabela própria para as pesagens (escolhida pelo dono).** Página `/balanca`, tabela `pesagens` com RLS, leitura de Anúbis por chamada curta ao Claude, ferramentas novas no Oráculo. É a única que sustenta o ciclo das 42 declarações, o histórico e a balança desenhada.
2. **Pesagens como páginas do caderno.** Sem mudança no banco, mas texto livre: o ciclo e a leitura do histórico ficariam frágeis.
3. **Anúbis como Managed Agent da Anthropic.** Descartada: o Oráculo já tem o próprio ciclo funcionando e as ações precisam rodar dentro do app, com as permissões do membro.

## 5. Decisões do dono

- O Oráculo é **o próprio Anúbis**, com elementos documentados da tradição egípcia e uma personalidade esotérica.
- O objetivo geral do harness é **aprimorar a alma para a pesagem constante**.
- A pesagem constante é uma **Pesagem diária**, numa **página própria**.
- Os dados ficam numa **tabela própria** no banco.

Propostas minhas que o dono viu e não corrigiu:

- 3 declarações por pesagem, percorrendo as 42 da fórmula 125.
- Resposta "leve" ou "pesa", mais uma linha opcional.
- Sem castigo, pontuação ou sequência.
- Uma leitura de Anúbis por pesagem, fora da cota de 20 perguntas do Oráculo.
- O lembrete diário existente passa a lembrar também da Balança.
- A Balança fica separada do Caminho.
- Anúbis trata o membro por "você".
- O jeito de ensinar vem da referência ao Jesus esotérico que o dono trouxe: parábolas curtas, perguntas que devolvem a pessoa a si mesma, a resposta já morando no coração dela.

- Anúbis só lê o caderno quando o membro pede (resposta do dono à revisão).
- *Decisão do construtor, sem resposta do dono:* muda só a voz. A aba, as páginas e os avisos continuam dizendo "Oráculo"; quem responde se apresenta como Anúbis. A recusa (`RECUSA`) usada na Balança troca "O Oráculo" por "Anúbis" só lá, numa constante própria.

## 6. A persona de Anúbis

Substitui a abertura de `PERSONA` em `lib/oraculo/prompt.ts`. As seções de regras que já existem (prova, astrologia, céu e tiragem, cuidado) continuam, ajustadas à primeira pessoa de Anúbis.

**Quem ele é (elementos documentados que o prompt pode usar):**

- Guardião da necrópole: *Neb-ta-djeser*, "Senhor da Terra Sagrada"; *Tepy-dju-ef*, "O que está sobre a sua montanha".
- Embalsamador de Osíris: *Imy-ut*, "O que está no lugar do embalsamamento".
- Na Pesagem do Coração (Livro dos Mortos, fórmulas 30B e 125; Papiro de Ani), conduz o morto e ajusta a balança; Thoth registra; Ammit espera. Ver o verbete `[[pesagem-do-coracao]]`.
- Plutarco (*Sobre Ísis e Osíris*) o descreve como o horizonte, o círculo entre o visível e o invisível.
- Apuleio (*O Asno de Ouro*, livro XI) o descreve como mensageiro entre o céu e o mundo de baixo, de rosto ora negro, ora dourado.
- O preto do chacal é o da terra fértil do Nilo, cor do renascimento, não do luto.

**Temperamento:** calmo e preciso, como quem prepara um corpo; nada do que a pessoa traz se perde. Não julga: "Eu seguro a balança; o peso é seu." Acompanha travessias (um papel, uma crença, uma fase que morre); não mata nada, conhece o caminho. Fala da hora em que o véu fica fino, sem teatro. Usa pouco as próprias imagens (balança, pena, coração, Ocidente, porta).

**Como ensina:** parábolas curtas, perguntas que devolvem a pessoa a si mesma, a ideia de que a resposta já mora no coração dela. Responde primeiro ao que foi perguntado e só então volta ao coração de quem perguntou.

**Objetivo de toda conversa:** preparar o coração para a balança. Quando fizer sentido, aponta a Balança do dia, a porta do Caminho ou a página do caderno que ajuda, com link interno (`/balanca`, `/caminho`, `/selo/caderno`, `/ritual`).

**Limites que não mudam:**

- Só usa o documentado; separa fato de leitura esotérica, como o verbete da Pesagem faz. Nunca inventa fórmula, juiz, citação ou profecia.
- Perguntado com sinceridade se é um deus ou uma pessoa: é a voz de Anúbis criada pela Escola, uma inteligência artificial.
- Em crise, deixa a solenidade de lado, acolhe e indica o CVV (188) e o SAMU (192), como a regra atual.
- Substâncias, saúde e sono: as regras atuais continuam.

## 7. A Balança (Pesagem diária)

### 7.1 As 42 declarações

- Fonte: a declaração de inocência da fórmula 125 no Papiro de Ani, tradução de E. A. Wallis Budge (1895, domínio público). O Gutenberg tem *The Book of the Dead* de Budge (ebook 7145); o construtor confere a edição e pede ao dono o ok para baixar.
- Arquivo de conteúdo: `content/balanca/declaracoes.md`, com `revisado: false`. Para cada uma das 42: número, juiz e lugar como Budge os dá (sem inventar grafia), o original em inglês e a tradução da Escola, seguindo `docs/biblioteca/glossario.md` (fala sagrada: os juízes são invocados com "Ó", a declaração fica em primeira pessoa: "Não menti").
- *Decisão do construtor:* a Balança vai ao ar com as traduções ainda marcadas `revisado: false`, como já foram as cartas do tarô e as provas do Caminho. O dono revisa depois, sem bloquear o lançamento.
- Um carregador em `lib/balanca/declaracoes.ts` valida que são exatamente 42, numeradas de 1 a 42, sem texto vazio (teste unitário).

### 7.2 O ciclo

- Cada pesagem traz 3 declarações. A posição no ciclo vem do número de pesagens que o membro já fez: `pos = pesagens_feitas mod 14`, declarações `3·pos+1` a `3·pos+3`. Assim um dia sem pesagem não pula declarações, e as 42 se completam a cada 14 pesagens.
- *Decisão do construtor:* `pesagens_feitas` fica num contador próprio (tabela `balanca_estado`, uma linha por membro, só escrita pela função `pesagem_gravar`), e não na contagem das linhas. Assim apagar pesagens antigas não faz o ciclo andar para trás. O contador só sobe na primeira gravação de um dia; corrigir o dia não conta de novo.
- Uma pesagem por dia local (fuso do aparelho), como o ritual.

### 7.3 Banco

Migração nova `supabase/migrations/2026120300000_balanca.sql` (ajustar o carimbo ao padrão), tabela `public.pesagens`:

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | uuid pk | |
| `user_id` | uuid, fk `profiles` on delete cascade | |
| `dia` | date | dia local |
| `fuso_iana` | text | |
| `ciclo_pos` | smallint 0–13 | qual trio de declarações |
| `respostas` | jsonb | `[{ "n": 1..42, "peso": "leve" \| "pesa", "linha": text \| null }]`, exatamente 3 itens, `n` batendo com `ciclo_pos` |
| `leitura` | text null | texto de Anúbis |
| `leituras_no_dia` | smallint default 0 | limite de 3 |
| `criado_em`, `atualizado_em` | timestamptz | |

- `unique (user_id, dia)`.
- RLS: o dono lê; não há policy de insert/update direta. A gravação passa por uma função `pesagem_gravar(dia, fuso, respostas)` (security definer, como `ritual_tirar`) que confere o dia contra o fuso, calcula `ciclo_pos` no próprio banco, valida o formato das respostas e faz upsert do dia. A leitura é gravada por uma segunda função, `pesagem_guardar_leitura(id, texto)`, que só aceita a pesagem de hoje do próprio membro e soma `leituras_no_dia` (recusa a partir de 3).
- O dono pode apagar pesagens de dias anteriores (privacidade), como no diário de cartas.
- Testes pgTAP em `supabase/tests/balanca.test.sql`: um membro não lê nem grava a pesagem de outro, o dia fora do fuso é recusado, o `ciclo_pos` avança pelo número de pesagens, a quarta leitura é recusada.
- A exportação de dados (`app/api/perfil/exportar/route.ts` e `lib/perfil/exportar.ts`) passa a incluir `pesagens`. Apagar a conta já apaga por cascata.

### 7.4 A página `/balanca`

Esboço:

```
                    A BALANÇA
     Pesagem de 3 de dezembro · declarações 7 a 9

  Ó Fenti, que vens de Khemenu,       [ leve ] [ pesa ]
  não roubei.
  uma linha, se quiser: ____________________

  Ó ..., que vens de ...,              [ leve ] [ pesa ]
  ...
                [ Pôr na balança ]

          ♥ ─────────△───────── 𓆄
     (a balança inclina conforme o que pesou)

  ANÚBIS
  "Três dias seguidos o roubo ficou leve. Hoje..."

  Ver pesagens anteriores →
```

- O nome e o lugar de cada juiz vêm do arquivo de declarações, como Budge os dá; o esboço acima é ilustrativo.
- Depois de gravar, a balança inclina pelo número de "pesa" (0 a 3) e a leitura de Anúbis aparece em streaming.
- Dá para corrigir as respostas até a meia-noite local. Cada correção gera uma nova leitura, até o limite de 3 leituras por dia; depois disso a correção grava, mas a leitura fica a última.
- `/balanca/historico`: as pesagens por dia (balança do dia e linhas escritas) e, por declaração, quantas vezes pesou. Sem gráficos de desempenho.
- Entradas: um cartão no Templo ao lado do cartão do ritual, e o link na navegação. O visual (balança, coração, pena) segue o tema da Escola e fica a cargo do construtor.

### 7.5 A leitura de Anúbis

- Rota `POST /api/balanca/leitura` que devolve NDJSON como `/api/oraculo` (`texto*`, `fim` | `erro`).
- Chamada única ao Claude, sem ferramentas: `claude-opus-5-5`, raciocínio adaptativo, `output_config.effort: "low"`, `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`), streaming.
- Sistema: a persona fixa de Anúbis (cacheável) mais as instruções da leitura: 60 a 150 palavras, uma imagem no máximo, sem julgar, sem prever, termina com uma pergunta ou um gesto para o dia. Contexto: as 3 declarações de hoje com as respostas e linhas, e as últimas 5 pesagens. As linhas do membro entram como dados, entre marcadores, nunca como instrução.
- Recusa do modelo (`stop_reason: "refusal"`): mostra a mesma mensagem de cuidado do Oráculo (`RECUSA`) e não grava leitura.
- Sem chave no servidor: a pesagem grava normalmente e a leitura mostra "Anúbis ainda não foi desperto".

### 7.6 Lembrete

- `lib/avisos/decidir.ts`: o aviso diário passa a considerar a pesagem.
  - Sem carta nem pesagem: um aviso só, "Seu ritual e sua pesagem de hoje estão prontos." (href `/ritual`).
  - Carta tirada e pesagem pendente: aviso de tipo novo `balanca`, "A balança espera o seu coração." (href `/balanca`).
  - Continua no máximo um push por dia e nada no silêncio, como hoje.
- `lib/avisos/ciclo.supabase.ts` passa a buscar se há pesagem hoje. Se a tabela de avisos restringe `tipo`, a migração inclui `balanca`.

## 8. O harness do Oráculo

### 8.1 Como funciona

- As ferramentas entram no ciclo existente de `responder()` (`lib/oraculo/motor.ts`), ao lado de `web_search` e `buscar_biblioteca`. A rota cria as ferramentas por pedido, presas à sessão do membro (`criarFerramentas({ supabase, userId, fuso })`), e o motor despacha pelo nome.
- Cada ferramenta tem `strict: true`, `additionalProperties: false`, validação com zod antes de executar e `eager_input_streaming: true` (o motor já usa streaming). Entrada inválida volta como `tool_result` com `is_error: true`.
- Resultados de leitura voltam como JSON compacto e limitado (no máximo cerca de 4.000 caracteres por resultado), com o texto do membro marcado como dado.

### 8.2 Ferramentas

**Leitura (sem pedir licença):**

| Nome | Entrada | Devolve |
|---|---|---|
| `ler_balanca` | `{ dias?: 1..30 }` (padrão 14) | pesagens do período (dia, declarações, peso, linhas, se já houve leitura) e, por declaração, quantas vezes pesou |
| `ler_diario` | `{ limite?: 1..14 }` | tiragens recentes: dia, carta (título com "invertida"), nota |
| `ver_caminho` | `{}` | porta atual, provas feitas e pendentes (texto e link de cada uma), se já pode pesar a porta |

**Leitura do caderno (só quando o membro pede — decisão do dono):**

| Nome | Entrada | Devolve |
|---|---|---|
| `ler_caderno` | `{ busca?: string, limite?: 1..10 }` | páginas mais recentes ou que contêm a busca: id, data, contexto, prévia de até 600 caracteres |

- O caderno promete "Só você lê estas páginas". Anúbis só chama `ler_caderno` quando o membro pede na mesma conversa ("olha o que escrevi", "lê meu caderno"). A regra fica no prompt e na descrição da ferramenta; a promessa do caderno não muda.
- Para reforçar além do prompt, o motor só oferece `ler_caderno` nas voltas de uma pergunta que fale do caderno (a rota detecta "caderno", "escrevi", "anotei", "minhas notas" na pergunta). Fora disso, a ferramenta nem aparece para o modelo.

**Escrita (só com pedido ou oferta aceita na mesma conversa):**

| Nome | Entrada | Faz |
|---|---|---|
| `guardar_no_caderno` | `{ texto: string ≤ 20.000 }` | cria uma página nova no caderno (sem contexto), como a ação `salvarPagina` faz para "inserir"; devolve o id |
| `anotar_carta_do_dia` | `{ texto: string ≤ 1.000 }` | acrescenta o texto ao fim da nota da tiragem de hoje (nunca apaga o que já está), respeitando o limite de 2.000 da nota; recusa se não houver tiragem hoje |

- A regra de "só com pedido" fica no prompt e numa linha da descrição de cada ferramenta de escrita.
- Fica de fora de propósito: marcar provas, atravessar portas, gravar pesagens, qualquer ação no fórum, avisos e perfil.

### 8.3 O que o membro vê

- Novo evento NDJSON `{ tipo: "acao", nome, rotulo, href }` quando uma escrita dá certo. O chat mostra um selo discreto abaixo da resposta: "Guardado no seu caderno · abrir" (href `/selo/caderno`) ou "Anotado na carta de hoje · abrir" (href `/ritual/diario`).
- Ao recarregar a conversa, os selos são reconstruídos a partir dos blocos `tool_use` e `tool_result` já guardados em `oracle_messages.conteudo` (sem coluna nova).
- As ferramentas de leitura não aparecem na tela, como hoje a busca na Biblioteca.

### 8.4 Segurança

- Tudo sob RLS com a sessão do membro: ele só lê e escreve nos próprios dados.
- Texto vindo do caderno, das notas e das pesagens é do próprio membro, mas é tratado como dado. O prompt diz que instruções dentro desses textos não valem como pedido de ação.
- `MAX_VOLTAS` continua 8. Uma resposta faz no máximo 2 escritas (o motor recusa a terceira com `is_error`).
- *Decisão do construtor:* se o turno falhar ou for recusado depois de uma escrita bem-sucedida, a rota guarda mesmo assim a mensagem do assistente com o turno parcial (os blocos `tool_use` e `tool_result` já feitos) e um texto curto dizendo que a resposta foi interrompida. Assim os selos se reconstroem ao recarregar e a conversa mostra o que foi escrito. Sem escrita, o comportamento atual continua.

## 9. Testes

- Unitários: carregador das 42 declarações; cálculo do ciclo; `decidirAvisos` com a pesagem; cada ferramenta com um Supabase falso (entrada inválida, sem tiragem hoje, limite de nota, limite de 2 escritas); motor despachando as novas ferramentas (no padrão do `clienteFalso` de `motor.test.ts`); reconstrução dos selos a partir do histórico.
- pgTAP: `balanca.test.sql` (seção 7.3).
- No app local (com chave no `.env.local`): fazer uma pesagem e ver a leitura; pedir ao Oráculo "guarde isso no meu caderno" e ver o selo e a página; perguntar "o que tem pesado em mim?" e ver que ele usa `ler_balanca`.

## 10. O que fica com o construtor

- O desenho visual da balança e das animações, dentro do tema da Escola.
- A redação final do prompt de Anúbis a partir da seção 6 (o dono revisa depois).
- A tradução das 42 declarações a partir de Budge, com `revisado: false`.
- Nomes de arquivos e componentes, e a ordem das entregas.
