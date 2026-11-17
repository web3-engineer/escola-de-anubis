# Escola de Anúbis — design da base (v0)

Data: 2026-11-17 · Status: aprovado pelo dono em 2026-11-17 (com as recomendações)

## 1. Intenção e porquê

A Escola de Anúbis é um app próprio (não faz parte da Zaeon) para quem está
"despertando": gente que acorda às 3h, vê coisas no céu, sonha com símbolos e
não tem com quem falar sobre isso a sério. Ela oferece cinco coisas que nenhum
app junta:

1. **Identidade cósmica**: a pessoa entra pelo mapa astral, e é o mapa que
   personaliza tudo o que ela vê depois.
2. **Oráculo 3AM**: responde em três camadas (antiga, recente e pessoal),
   sempre com prova verificável.
3. **Biblioteca**: estudo sério de ocultismo, esoterismo e Thelema, com autor,
   obra e página.
4. **Fórum dos Despertos**: uma tribo fechada, sem algoritmo, sem influencer e
   sem briga.
5. **Alquimia Real**: área reservada para estudar como cientista/alquimista,
   com responsabilidade.

Esta entrega é a **base**. Os cinco módulos funcionam de ponta a ponta, o
visual já sai caprichado (identidade da imagem de referência) e o conteúdo se
aprofunda depois.

## 2. Objetivos, não-objetivos e anti-objetivos

**Objetivos da base**
- Site com PWA bem feito: instalável no celular, com ícone, splash, tela
  cheia e casca offline.
- Mapa astral **calculado de verdade**: Sol, Lua, Ascendente, as 12 casas,
  Nodo Norte e Raio dominante.
- Oráculo com IA e **links reais**, que vêm da busca web e nunca são
  inventados.
- Fórum com contas reais, posts, fotos, comentários e seguir.
- Biblioteca e Alquimia com **alguns verbetes de exemplo** que mostram o
  formato definitivo.
- Acesso por **convite**: começa com um grupo pequeno.

**Não-objetivos (ficam para depois)**
- App nativo e lojas (Apple/Google).
- Mensagens privadas entre membros. A conversa da base acontece em
  comentários (decisão minha, ver §12).
- Pagamentos e assinatura.
- Notificações push.
- Moderação automática por IA.
- Outros idiomas além do português.
- Trânsitos detalhados, sinastria e progressões.

**Anti-objetivos (se acontecer, falhou mesmo funcionando)**
- Feed com algoritmo de engajamento, ranking de popularidade, anúncios.
- Vender ou expor dados do mapa. O mapa é da pessoa.
- Oráculo exibir um link, fonte ou "prova" que não veio de uma busca real.
- Conteúdo genérico de autoajuda ("pense positivo") para quem tem um mapa
  profundo.
- Alquimia ensinar a preparar, extrair, dosar ou conseguir substância
  controlada, ou romantizar o uso.
- Visual de "app esotérico genérico" (roxo, glitter, fonte cursiva barata).

## 3. Restrições

- **Pasta e repositório próprios**: `~/Documents/Projects.nosync/escola-de-anubis`.
- **Público adulto (18+)**: confirmação na entrada.
- **LGPD**: o mapa e a data, hora e local de nascimento são dados pessoais.
  São privados por padrão, a pessoa pode exportar e apagar tudo, e as fotos do
  fórum têm a **localização (EXIF/GPS) removida** antes de salvar.
- **Direito autoral na Biblioteca**: texto integral só de obras em domínio
  público no Brasil (autor morto há mais de 70 anos). Exemplos: Liber AL
  (Crowley, †1947), Kybalion (1908), Corpus Hermeticum na tradução de
  G.R.S. Mead (†1933) e Sefer Yetzirah na tradução de W.W. Westcott (1887).
  De autores modernos entram resumo próprio, referência completa e citação
  curta.
- **Licença do cálculo astral**: nada de Swiss Ephemeris (AGPL). Usamos
  `astronomy-engine` (MIT) e código próprio para casas e nodo.
- **Custo do Oráculo**: cada pergunta custa dinheiro, por isso há um limite
  diário por pessoa (ver §7.4).

## 4. Abordagens consideradas

| | A. Next.js + Supabase + Vercel | B. Next.js + Postgres próprio no VPS/Contabo |
|---|---|---|
| Prós | Mais rápido de chegar a um resultado caprichado; login, banco, fotos, tempo real e regras de privacidade no banco já prontos; sem servidor para cuidar; região São Paulo | Tudo na máquina do dono; reaproveita SearXNG e modelos locais (Oráculo quase grátis) |
| Contras | Contas novas; Oráculo pago por uso | Mais montagem e manutenção (deploy, backup, login próprio); banda lenta do servidor pesa em fotos e texturas |

**Escolhida pelo dono: A.** Se o custo do Oráculo pesar, ele migra depois para
os modelos locais da Contabo sem mudar o resto. O app nativo e a ideia de
morar dentro da Zaeon foram descartados pelo dono.

## 5. Arquitetura

- **Web**: Next.js (App Router, TypeScript), Tailwind e Framer Motion, com
  deploy na Vercel. O Supabase é provisionado pela integração do Marketplace
  da Vercel, para as variáveis de ambiente já virem ligadas.
- **Banco, login e arquivos**: Supabase (Postgres + Auth + Storage +
  Realtime), região `sa-east-1`. A privacidade é garantida por **RLS** em todas
  as tabelas.
- **Login**: link mágico por e-mail e Google. O cadastro exige um **código de
  convite** válido e a confirmação de 18+.
- **IA**: SDK oficial `@anthropic-ai/sdk` chamado direto do servidor (rota do
  Next), modelo `claude-opus-5-5`, com streaming e as configurações do §7.4.
- **Cálculo astral**: módulo TypeScript puro em `lib/astro/`, que roda no
  servidor e tem testes contra mapas de referência.
- **Geocodificação** da cidade natal: API de geocoding do Open-Meteo (gratuita,
  sem chave), que devolve latitude, longitude e fuso IANA. O fuso histórico
  (horário de verão antigo no Brasil) sai do tzdata, via `Intl`/Luxon com o
  nome IANA.
- **PWA**: `manifest.webmanifest`, service worker (Serwist ou equivalente),
  ícones maskable, splash, `display: standalone`, cache da casca, do Selo e
  das páginas da Biblioteca já lidas, convite de instalação próprio (no iOS,
  com instruções de "Adicionar à Tela de Início") e página offline temática.
- **Conteúdo da Biblioteca e da Alquimia**: arquivos Markdown versionados no
  repositório (`content/biblioteca/…`, `content/alquimia/…`), sem CMS na
  base.

## 6. Identidade visual

Referência: `docs/referencia/anubis.webp`, enviada pelo dono e usada como arte
do portal de entrada (ver §12).

- **Paleta (tokens)**:
  - `noite` #0B0707 (fundo)
  - `carvao` #160D0C (superfícies)
  - `sangue` #7E1A17 (lua, primário)
  - `brasa` #C0392B (realce e foco)
  - `ouro` #C9A45C (traços, títulos, ícones)
  - `bronze` #8A6A3B (bordas)
  - `pergaminho` #E8DCC4 (texto longo)
  - `cinza-cinza` #8C7F75 (texto secundário)
- **Contraste**: texto com contraste AA sobre `noite` e `carvao`. O ouro
  aparece só em títulos e traços, nunca em parágrafos longos.
- **Tipografia**: Cinzel (títulos, caixa alta espaçada), Cormorant Garamond
  (leitura) e uma sans discreta para a interface (Inter ou similar).
- **Ornamentos (SVG próprios)**: o círculo dourado fino como moldura de
  seções, as luas crescentes duplas, a estrela de 8 pontas, o ankh como
  marcador de lista e item ativo, e faixas de hieróglifos como divisórias.
- **Textura e movimento**: grão de papel queimado e fumaça vermelha lenta no
  fundo (canvas ou CSS leve, que respeita `prefers-reduced-motion`), e uma lua
  que "respira" no Templo.
- **Modo 3AM**: entre 0h e 5h no horário do aparelho, o fundo escurece mais, a
  lua fica mais vermelha e o Oráculo ganha destaque no Templo.
- **Ícone do app**: cabeça de Anúbis estilizada em ouro sobre a lua vermelha,
  com versões maskable.

## 7. Módulos

### 7.1 Rito de entrada (onboarding)

1. **Portal**: arte de Anúbis, a frase de entrada e o botão "Iniciar o rito".
2. **Convite**: código de convite e confirmação de 18+ e dos termos.
3. **Login**: e-mail (link mágico) ou Google.
4. **Nascimento**: nome, data, hora (ou "não sei a hora") e cidade, com busca
   e autocompletar.
5. **Perguntas do Desperto**: 7 perguntas curtas (texto e pontuação
   rascunhados pelo construtor, ver §12) de múltipla escolha que,
   junto com o mapa, sugerem o capítulo inicial (§7.2.2).
6. **Revelação do Selo**: animação da roda montando e caindo no Templo.

Quem não sabe a hora recebe um mapa calculado ao meio-dia local, **sem
Ascendente e sem casas**, e o app marca isso na interface. A Lua aparece com
o aviso "pode variar alguns graus".

### 7.2 Meu Selo (mapa astral)

- **Roda zodiacal** em SVG, desenhada em ouro sobre a lua: signos, cúspides
  das casas, planetas e Nodo Norte.
- **Destaques**: Sol, Lua e Ascendente com leitura curta, as 12 casas com
  leitura curta, o Nodo Norte como "Sua Missão", o Raio dominante e o
  capítulo atual do Mapa do Desperto.
- **Leituras**: textos de modelo próprios (signo, casa e combinações
  principais), escritos em Markdown em `content/astro/`. Nada de leitura
  gerada por IA a cada visita.

#### 7.2.1 Cálculo

- **Corpos**: Sol, Lua, Mercúrio, Vênus, Marte, Júpiter e Saturno, mais
  Urano, Netuno e Plutão, em longitude eclíptica geocêntrica tropical, via
  `astronomy-engine`.
- **Ascendente e MC**: a partir do tempo sideral local e da obliquidade.
- **Casas**: sistema **Placidus** (o padrão no Brasil). Em latitudes acima de
  ~66° cai para Casas Iguais.
- **Nodo Norte**: **nodo médio** (fórmula de Meeus).
- **Testes**: ao menos 5 mapas de referência conhecidos, com tolerância de
  0,5° nos planetas e 1° em Ascendente e cúspides.

#### 7.2.2 Mapa do Desperto (proposta minha, a confirmar pelo dono)

São 7 capítulos de iniciação:

1. **O Chamado**: sinais e as 3h.
2. **A Sombra**.
3. **A Travessia**: morte e Anúbis.
4. **O Renascimento**.
5. **A Vontade**: Nodo Norte e Thelema.
6. **A Obra**: alquimia interior.
7. **O Retorno**: servir à tribo.

O capítulo inicial sai das 7 perguntas do rito, com um peso do mapa: casa 8
ou Escorpião forte puxa para a Travessia, e Plutão ou casa 12 angulares puxam
para a Sombra. A pessoa pode refazer as perguntas ou escolher o capítulo
manualmente. O capítulo alimenta a camada Pessoal do Oráculo e as
recomendações do Templo.

#### 7.2.3 Raio dominante (sugestão aceita pelo dono)

Usa os 7 Raios da astrologia esotérica de Alice Bailey. Como vários signos
transmitem 2 ou 3 raios, o raio de um signo é definido pelo **raio do seu
regente esotérico**, que é um valor único:

| Regente | Raio |
|---|---|
| Vulcano | 1 |
| Plutão | 1 |
| Sol | 2 |
| Júpiter | 2 |
| Saturno | 3 |
| Mercúrio | 4 |
| Lua | 4 |
| Vênus | 5 |
| Marte | 6 |
| Netuno | 6 |
| Urano | 7 |

Essa regra é decisão minha (§12).

- **Raio da Alma**: o raio do signo do Ascendente.
- **Raio da Personalidade**: o raio do signo do Sol.
- **Raio dominante**: o raio mais frequente entre Sol, Lua, Ascendente e o
  regente esotérico do Ascendente. O empate é desfeito pelo Ascendente.

Sem hora de nascimento, só existe o Raio da Personalidade.

### 7.3 Templo (início)

- Saudação personalizada ("Centelha de Escorpião, Ascendente em…").
- Lua do dia (fase e signo).
- **Uma leitura recomendada**: verbete da Biblioteca escolhido pelas tags do
  mapa e do capítulo.
- Atalho grande para o Oráculo (maior ainda no modo 3AM).
- Últimos 5 posts do Fórum.

### 7.4 Oráculo 3AM

- **Interface**: chat, com histórico de conversas privado.
- **Resposta em três camadas**, mostradas em seções (ou abas no celular):
  - **Antiga**: o que as tradições registraram, com obra, autor e trecho.
    Prioriza a Biblioteca e, fora dela, cita a fonte pela busca.
  - **Recente**: quem viu ou registrou isso agora: links para foto, vídeo,
    documento oficial e reportagem. Sempre que houver, dá a **explicação
    comum** (Starlink, balão, satélite, fenômeno conhecido).
  - **Pessoal**: o que isso significa para o mapa da pessoa e para o capítulo
    atual dela.
- **Regra "sem fake"**: a interface só exibe URLs que vieram dos blocos
  `web_search_result` ou das citações da resposta. Um link escrito no texto
  pelo modelo que não esteja nessa lista é removido. Cada link mostra o
  domínio e abre fora do app.
- **Termos da Biblioteca**: o modelo recebe a lista de verbetes (slug e
  título) e marca termos como `[[slug]]`; a interface transforma isso em link
  interno.
- **Citações verificáveis na camada Antiga**: o Oráculo tem uma ferramenta
  própria, `buscar_biblioteca(consulta)`, que faz busca textual nos verbetes e
  nos textos-fonte e devolve trechos com âncora.
  - Uma citação literal só pode vir dessa ferramenta (com link para o trecho)
    ou de um resultado da busca web (com link externo).
  - Fora disso, o modelo resume sem aspas e diz que é resumo.
- **Publicar**: "Publicar como relato" leva a pergunta (e, opcionalmente, um
  resumo) para o editor do Fórum.
- **Configuração da API**:
  - modelo `claude-opus-5-5`, com streaming
  - pensamento adaptativo, `output_config.effort: "medium"`
  - ferramenta `web_search_20260209` com `max_uses` em torno de 5
  - `fallbacks: "default"` (beta `server-side-fallback-2026-07-01`)
  - prompt de sistema fixo e cacheado (persona, regras e lista de verbetes),
    com o mapa e o capítulo do usuário depois do ponto de cache
- **Tratamento de `stop_reason`**: tratar `refusal` (mensagem respeitosa) e
  `pause_turn` (continuar o turno).
- **Limite**: 20 perguntas por dia por pessoa na base (decisão minha,
  configurável). O admin não tem limite.
- **Segurança**: perguntas sobre crise (suicídio, surto) recebem acolhimento e
  o CVV 188, além de SAMU 192 em emergência. Perguntas sobre preparar
  substâncias são redirecionadas para os princípios da Alquimia (sem receita).

### 7.5 Biblioteca

- **Tradições**: Cabala e Yetzirah, Egito, Suméria, Vedas, Dogon, Maias,
  Hermetismo, Alquimia, Thelema e Ocultismo moderno.
- **Verbete**: título, tradição, resumo, corpo, **fontes** (autor, obra, ano,
  página/capítulo e link para texto em domínio público quando houver), termos
  relacionados e tags (signos, casas, capítulos), usadas para recomendar.
- **Textos-fonte**: leitor de obras em domínio público, dividido em
  capítulos/versículos com âncoras, para o verbete apontar para o trecho
  exato.
- **Busca** por título e termo.
- **Língua dos textos-fonte (decisão do dono)**: o original em domínio
  público (em inglês) e, ao lado, uma **"tradução da Escola"** própria, feita
  com IA e revisada, marcada como tal. As âncoras de versículo/capítulo são
  as mesmas nas duas colunas; no celular, alterna-se entre elas.
- **Seed da base**: cerca de 12 verbetes (pelo menos 1 por tradição; Thelema
  com Verdadeira Vontade e Liber AL) e 3 textos-fonte (Liber AL, Kybalion,
  Sefer Yetzirah/Westcott). A curadoria editorial é do dono.

### 7.6 Fórum dos Despertos

- **Post**:
  - tipo: Relato das 3h, Sonho, Avistamento ou Reflexão
  - texto
  - até 4 fotos (EXIF removido, compressão no cliente)
  - quando aconteceu e local opcional em texto livre (ex.: "Baturité, CE")
- **Interação**: comentar, seguir e uma única reação ("ressoa"), sem contador
  público de seguidores.
- **Feed** em ordem cronológica, com abas **Todos** e **Seguindo**. Novos
  posts chegam em tempo real ("3 novos relatos").
- **Perfil público**: nome escolhido, avatar e só os campos do mapa que a
  pessoa liberar (padrão: nenhum).
- **Denúncia** de post ou comentário vai para a fila do admin, e a pessoa pode
  bloquear outra.

### 7.7 Alquimia Real

- **Portão**: candidatura curta com motivação, trilha de interesse (A, B ou
  ambas), confirmação de 18+ e aceite do Termo da Alquimia. O dono aprova ou
  recusa. Sem aprovação, a área não aparece.
- **Sala A, Plantas, Óleos e Essências**: fichas com nome popular e
  científico, uso histórico e tradição, intenção, uso aromático e diluição em
  óleo carreador, contraindicações (gestação, crianças, animais, alergias),
  referência histórica e botânica. Seed de cerca de 5 fichas.
- **Sala B, Substâncias Sagradas e Redução de Danos**:
  - **fichas** de contexto: o que os antigos usavam, onde, por quê, riscos
    reais, interações perigosas, quem não deve usar (histórico de psicose,
    medicações), set & setting, guardião sóbrio, sinais de emergência,
    integração e **aviso legal por país** (Brasil em destaque)
  - **nunca**: preparo, extração, dose de substância controlada ou onde
    conseguir
  - **seed**: cerca de 3 fichas
- **Cadernos de pesquisa**: o relato tem formato estruturado: contexto,
  intenção, set & setting, o que sentiu, o que deu errado, o que integrou e
  referências. Só membros aprovados leem e comentam.
- **Conteúdo e revisão (decisão do dono)**: o construtor escreve todo o
  conteúdo inicial com fontes, e o dono revisa antes de abrir para o grupo.
  As fichas da Sala B têm o campo `revisado: false` e **a Sala B só exibe
  fichas com `revisado: true`**, que o dono marca depois de aprovar o texto de
  riscos e o aviso legal. Até lá, a sala mostra "em preparação".
- **Regras visíveis** no topo de cada sala, com denúncia e moderação manual
  pelo dono.

### 7.8 Perfil e privacidade

- Editar os dados de nascimento (recalcula o Selo) e escolher o que do mapa
  fica visível aos membros.
- **Exportar meus dados** em JSON (LGPD).
- **Apagar conta**: remoção em cascata, fotos incluídas.

### 7.9 Admin (só o dono)

- Gerar e revogar códigos de convite: uso único, com validade e com o nome de
  quem convidou.
- Aprovar ou recusar candidaturas da Alquimia.
- Fila de denúncias: ocultar, remover e suspender.
- Painel simples: membros, perguntas ao Oráculo por dia (custo) e posts.

## 8. Modelo de dados (Supabase/Postgres, todas as tabelas com RLS)

- `profiles`: id (= auth.users), nome_exibicao, avatar_url, papel
  (membro|admin), alquimia_status (nenhum|pendente|aprovado|recusado),
  capitulo (1–7), visibilidade (jsonb), criado_em.
- `birth_data`: user_id, data, hora (null = desconhecida), cidade, lat, lon,
  fuso_iana. **Só o próprio dono lê.**
- `charts`: user_id, calculado_em, dados (jsonb com posições, casas,
  asc/mc, nodo, raios), versão_do_cálculo.
- `invites`: código, criado_por, usado_por, expira_em, revogado.
- `oracle_threads` / `oracle_messages`: conversa, papel, conteúdo (blocos
  JSON), links_validos (jsonb), tokens, criado_em. **Só o dono lê.**
- `posts`: autor, tipo, texto, ocorrido_em, local_texto, espaco
  (forum|alquimia_a|alquimia_b), oculto, criado_em.
- `post_images`: post_id e path no Storage (bucket privado com URLs
  assinadas).
- `comments`, `reactions`, `follows`, `blocks`, `reports`.
- `alquimia_applications`: user_id, motivação, trilhas, aceite_termo_em,
  status, decidido_por.

Posts com espaço `alquimia_*` são visíveis só para quem tem
`alquimia_status = aprovado`.

## 9. Telas (mapa de rotas)

| Rota | Tela |
|---|---|
| `/` | Portal (deslogado) ou Templo (logado) |
| `/rito/*` | Onboarding |
| `/selo` | Meu Selo |
| `/oraculo`, `/oraculo/[id]` | Oráculo |
| `/biblioteca`, `/biblioteca/[tradicao]`, `/biblioteca/v/[slug]`, `/biblioteca/textos/[obra]#[trecho]` | Biblioteca |
| `/forum`, `/forum/p/[id]`, `/membro/[id]` | Fórum |
| `/alquimia`, `/alquimia/candidatura`, `/alquimia/a`, `/alquimia/b`, `/alquimia/ficha/[slug]` | Alquimia |
| `/perfil` | Perfil e privacidade |
| `/admin/*` | Admin |
| `/offline` | Offline |

**Navegação**: no celular, uma barra inferior com 5 ícones (Templo, Oráculo,
Biblioteca, Fórum, Selo), com a Alquimia aparecendo no Templo para quem foi
aprovado. No desktop, uma barra lateral.

## 10. Variáveis de ambiente

- `ANTHROPIC_API_KEY`
- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
  `SUPABASE_SERVICE_ROLE_KEY` (vêm da integração)
- `ORACULO_LIMITE_DIARIO` (padrão 20)
- **Domínio (decisão do dono)**: começa no subdomínio gratuito `*.vercel.app`.
  O domínio próprio e o e-mail com remetente próprio entram quando o dono
  comprar o domínio. Até lá, o link mágico usa o e-mail embutido do Supabase
  (suficiente para um grupo pequeno), e o login com Google funciona desde o
  início.
- `RESEND_API_KEY` e domínio de envio (quando houver domínio): SMTP próprio do Supabase Auth para o
  link mágico, porque o e-mail embutido do Supabase tem limite muito baixo
- `ADMIN_EMAILS` (bootstrap do primeiro admin)

## 11. Fica para o construtor

Escolha de bibliotecas de UI, a forma exata do service worker, a estrutura de
pastas, o formato interno das seções do Oráculo, a compressão de imagens e o
texto dos modelos de leitura dentro dos limites deste documento.

## 12. Decisões que tomei (o dono pode trocar)

- A arte enviada é usada como imagem do portal; o ícone do app é desenhado à
  parte, no mesmo estilo.
- Sem mensagens privadas na base; a conversa acontece em comentários.
- Limite de 20 perguntas por dia no Oráculo.
- Convites só pelo admin no início (membros não convidam).
- Placidus, com Casas Iguais acima de 66°; nodo médio.
- Uma única reação ("ressoa") e nenhum contador público de seguidores.
- Leituras do Selo são textos de modelo fixos, não IA.
- O raio de cada signo é o raio do seu regente esotérico (tabela no §7.2.3).
- As 7 perguntas do rito e a pontuação dos capítulos são rascunhadas pelo
  construtor e ajustáveis por arquivo de conteúdo.
- O Oráculo só cita literalmente o que veio de `buscar_biblioteca` ou da
  busca web.
- O e-mail do link mágico sai pelo Resend (integração da Vercel).
