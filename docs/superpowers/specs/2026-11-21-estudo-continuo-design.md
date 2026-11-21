# Estudo contínuo — Caderno, Pergaminho do dia, Retomar estudos, Natureza e filtros

Data: 2026-11-21 · Branch: `claude/noobs-corrections-pack-45390b` · Itens C1, C2, C4, C6, C12 de `docs/pack-correcoes.md`

## Intenção

A Escola de Anúbis deve funcionar como um lugar de **estudo contínuo**, não só de visita: o membro entra, retoma
de onde parou, recebe um ensinamento do dia, encontra o que procura e registra o que pensou. O ponto de partida foi
um roadmap feito com o ChatGPT; deste lote ficaram os cinco itens abaixo. O visual atual (fundo escuro, serifa,
dourado, bordas finas, cinco abas) **não muda**: tudo entra dentro dele.

## Objetivos

1. **Caderno (C12)** — um caderno particular, sempre à mão, para escrever qualquer coisa (sonho às 3h, dúvida de
   leitura, intuição).
2. **Pergaminho do dia (C2)** — uma frase por dia, com autor, obra e link para o trecho exato na Biblioteca.
3. **Retomar estudos (C1)** — o Templo mostra o último livro e o último verbete abertos, com link para continuar.
4. **Natureza do conteúdo (C4)** — todo verbete e todo livro declara sua natureza: HISTÓRICO, FILOSÓFICO,
   TRADICIONAL, SIMBÓLICO ou PRÁTICO, para o aluno aprender a separar história, tradição, interpretação e prática.
5. **Filtros na busca (C6)** — filtrar a Biblioteca por tipo, natureza e tradição, com ou sem termo de busca.

## Não-objetivos

- Sincronizar o "Retomar estudos" entre aparelhos (continua no aparelho, como o progresso de leitura já é).
- Marcações/sublinhados dentro do texto dos livros (C10, fora do lote).
- Favoritos, trilhas, categorias novas no Fórum (fora do lote).
- Caderno compartilhado ou colaborativo.

## Anti-objetivos (seria fracasso mesmo funcionando)

- Alguém além do dono conseguir ler uma página do caderno — inclusive admins pela interface. A barreira é a RLS do banco.
- Perder texto escrito no caderno (queda de rede, fechar o painel no meio, trocar de página).
- O lápis atrapalhar a leitura: cobrir texto, brigar com o sino ou com a barra inferior, ou o painel ficar atrás do teclado no celular.
- Frase do Pergaminho sem fonte verificável, ou natureza atribuída sem critério.
- Mudar o visual existente da Escola.

## Restrições do projeto

- Next.js 16.4 (App Router) — **ler `node_modules/next/dist/docs/` antes de escrever código** (AGENTS.md).
- Supabase com RLS em toda tabela; migração nova em `supabase/migrations/`, no estilo de `20261119000000_ritual.sql`
  (policies nomeadas em português, `revoke`/`grant` explícitos).
- Sessão via `exigirMembro()` (`lib/sessao.ts`); escrita por Server Actions validadas com zod (padrão de `lib/forum/acoes.ts`).
- Conteúdo da Biblioteca em markdown com frontmatter (`content/biblioteca/`), lido por `lib/biblioteca/carregar.ts`.
  Testes de conteúdo em `lib/biblioteca/conteudo.test.ts` já obrigam fontes em todo verbete.
- Testes com vitest; a base está verde (48 arquivos, 267 testes).
- Fuso de referência da Escola: `America/Sao_Paulo`.

## Abordagens consideradas (Caderno)

| | Abordagem | Troca |
|---|---|---|
| **1 (escolhida)** | Painel cliente no layout `(app)`, persistência direta no Supabase com salvamento automático | Fica aberto enquanto se navega; mesmo padrão das notas do ritual |
| 2 | Rota `/caderno` interceptada desenhada por cima da página | Botão voltar fecha o painel, mas ele fecha a cada troca de página — contraria "abrir a qualquer hora e seguir lendo" |
| 3 | Local-first com sincronização | Funciona offline, mas exige resolver conflito celular × computador; custo alto para o ganho |

Escolhida a 1 (o membro deixou o "como" comigo), com um empréstimo da 3: **rascunho local** quando a rede falhar.

Os itens C1, C2, C4 e C6 têm um caminho único sensato (seguir os padrões existentes) e não tiveram abordagens alternativas.

---

## C12 · Caderno

### Decidido com o membro

- **Lápis fixo no topo do app, em toda tela** de membro. Celular: no topo, ao lado do sino (`app/(app)/layout.tsx`,
  hoje `fixed top-2 right-3`). Computador: canto superior direito, fixo (o sino do computador fica na barra lateral).
- **Abre sobre parte da tela, nunca em tela cheia.** A página de trás continua visível.
- **Aparência de livro**: papel de pergaminho com pauta, data no alto da página, letra da Escola.
- **Escreve-se qualquer coisa**, salva sozinho.
- **Ao tocar no lápis abre a última página escrita**, com botão **"Nova página"**.

### Proposto por mim (o membro pode corrigir)

- **Forma do painel**: celular — sobe de baixo, ~60% da altura (`dvh`); computador — desliza pela direita, ~420px de
  largura, altura cheia abaixo do topo. Fecha com ✕, tecla Esc ou tocando fora (no celular). Fechar nunca descarta texto.
- **Contexto automático**: ao **criar** uma página, ela registra onde o membro estava, se for na Biblioteca:
  - `/biblioteca/v/[slug]` → verbete (título do verbete);
  - `/biblioteca/textos/[obra]/[cap]` → trecho de livro ("Caibalion 1:3"). A âncora vem do hash da URL ou, sem hash
    (o caso normal de leitura), do parágrafo visível que o leitor já grava em `lerProgresso(obra)` quando o `cap`
    bate. Sem nenhuma das duas → contexto "capítulo" (`ancora` ausente, "Caibalion · cap. 1");
  - `/biblioteca/textos/[obra]` → livro.
  O cliente envia caminho + âncora candidata; o servidor valida que a âncora existe naquele capítulo.
  Fora da Biblioteca, sem contexto. O contexto aparece no alto da página ("escrita em: Caibalion 1:3") como link.
  O contexto é fixado na criação; continuar escrevendo a página em outro lugar não o muda. *(decisão minha, após revisão)*
- **Dica de contexto**: se o membro abre o lápis na Biblioteca e a última página tem outro contexto (ou nenhum),
  o painel mostra discretamente "Você está em *Caibalion 1:3* — começar uma página aqui?" (atalho para Nova página).
- **"Suas notas sobre isto"**: listas ao final, só com as páginas do próprio membro; tocar abre o painel na página.
  Casamento sempre por `tipo` + `slug` (`liber-al` é slug de verbete **e** de livro):
  - verbete → páginas `tipo=verbete` com aquele slug;
  - capítulo de livro → páginas `tipo in (trecho, capitulo)` daquela obra com o mesmo `cap`;
  - ficha do livro → todas as páginas daquela obra (livro, capítulo e trecho). *(decisão minha, após revisão)*
- **Folhear**: setas ‹ página anterior / próxima › no rodapé do painel, em ordem de criação.
- **Página vazia não fica guardada**: "Nova página" mostra uma página em branco que só vira linha no banco no primeiro
  caractere. Se a página aberta já está vazia, "Nova página" não faz nada. Se o membro apaga todo o texto de uma
  página já salva, ela continua aberta vazia enquanto ele estiver nela; ao sair dela (fechar, folhear, nova página),
  a página vazia é removida sem perguntar — não há texto a perder. Por isso a coluna aceita texto vazio
  (0–20000) e quem remove a vazia é a ação de salvar. *(decisão minha, após revisão)*
- **Arrancar página**: apagar com confirmação ("Arrancar esta página? Não dá para desfazer.").
- **Publicar no Fórum**: botão "Levar ao Fórum" abre `/forum/novo?de=<id da página>`; a página do editor carrega o
  texto **no servidor** (a RLS garante que é do próprio membro) e preenche o editor existente, com tipo "Reflexão"
  pré-selecionado. O membro revisa e publica pelo fluxo normal. O texto vai **inteiro** (o corte de 2000 caracteres
  de hoje vale só para `?texto=`); se passar de 8000, o editor avisa "O Fórum aceita até 8000 caracteres — corte
  antes de publicar" e a validação existente impede publicar. Nada é cortado sem o membro ver. *(decisão minha, após revisão)* A página do caderno continua particular; o post é uma
  cópia. (O tipo "Caderno de pesquisa" do Fórum é só da Alquimia — `lib/forum/acoes.ts` — e **não** é usado aqui.)
  O texto nunca vai na URL.
- **Índice**: `/selo/caderno` lista todas as páginas (data, contexto, primeiras linhas), mais recentes primeiro;
  link "Meu caderno" no Selo e "todas as páginas" no painel. Tocar numa página abre o painel nela.

### Dados

Tabela `public.caderno_paginas`:

| coluna | tipo | regra |
|---|---|---|
| `id` | uuid pk | `gen_random_uuid()` |
| `user_id` | uuid | `references profiles on delete cascade`, not null |
| `texto` | text | not null, `char_length(texto) <= 20000` (vazio só transitório, ver acima) |
| `contexto` | jsonb | null ou `{ tipo: "verbete"|"livro"|"capitulo"|"trecho", slug, cap?, ancora?, titulo, href }` |
| `criado_em` | timestamptz | `default now()` |
| `atualizado_em` | timestamptz | `default now()`, atualizado em cada gravação |

- O `id` é gerado **no cliente** (`crypto.randomUUID()`) ao criar a página, para o rascunho offline ter chave estável;
  o servidor faz upsert por `id` restrito ao dono.
- Índice `(user_id, criado_em desc)` e índice para `(user_id, (contexto->>'tipo'), (contexto->>'slug'))`.
- A exportação de dados do membro (`/api/perfil/exportar`, `lib/perfil/exportar.ts`) passa a incluir as páginas do caderno.
- RLS: uma policy por operação, todas `user_id = auth.uid()` (select, insert com check, update com check, delete).
  Nenhuma exceção para admin. `revoke all ... from anon`.
- O `contexto` é **montado no servidor** a partir do caminho enviado pelo cliente (o servidor resolve o título com
  `lerVerbete`/`lerTexto`); caminho desconhecido → `null`. O cliente nunca manda título nem href prontos.

### Comportamento de salvamento

- Salva por Server Action com debounce de ~1s após parar de digitar, e também ao fechar o painel, trocar de página
  do caderno e no `visibilitychange` para oculto.
- Indicador discreto: "salvando…" / "salvo" / "sem conexão — guardado neste aparelho".
- Falha de rede: o texto vai para `localStorage` (`anubis:caderno:rascunho:<id>`, junto com o contexto de criação e o
  `atualizado_em` do servidor que o rascunho conhecia) e é reenviado na próxima abertura ou quando a rede voltar.
- Conflito: se o servidor mudou desde a versão que o rascunho conhecia (a página foi editada em outro aparelho), o
  rascunho **não sobrescreve nem é descartado**: vira uma página nova "(cópia guardada neste aparelho)" com o mesmo
  contexto. Sem conflito, o rascunho é gravado normalmente.
- Duas abas/aparelhos abertos ao mesmo tempo na mesma página: vale a última gravação (caderno pessoal; aceitável).
  *(decisões minhas, após revisão)*

### Acessibilidade e encaixe visual

- Lápis: botão com `aria-label="Abrir caderno"`, mesmo tamanho e estilo do sino no celular.
- Painel: `role="dialog"`, foco vai para o texto ao abrir e volta ao lápis ao fechar.
- Camadas: barra inferior é `z-40`, sino `z-30`; painel acima de ambos.
- No celular, o painel deve continuar visível com o teclado aberto (usar `dvh`/`visualViewport`); conferir no iOS.

---

## C2 · Pergaminho do dia

- Arquivo de conteúdo `content/pergaminho/frases.md` (frontmatter com lista) — ~60 frases curadas dos livros que já
  estão na Biblioteca, na tradução da Escola. Cada frase: `texto`, `autor`, `obra`, `link` para a âncora exata
  (`/biblioteca/textos/<obra>/<cap>#<ancora>`).
- Escolha do dia: índice determinístico pelo dia do ano em `America/Sao_Paulo` (todos veem a mesma frase no mesmo dia).
- Teste de conteúdo: toda frase tem os quatro campos, o `link` aponta para obra e âncora que existem, e o `texto`
  aparece literalmente (sem acento/caixa, tolerando reticências) na tradução daquela seção.
- No Templo, um painel "PERGAMINHO DO DIA" logo abaixo da saudação, antes do cartão do ritual.

## C1 · Retomar estudos

- `gravarProgresso` passa a gravar também `em` (timestamp). Entradas antigas sem `em` contam como mais antigas.
- A página do verbete grava `anubis:ultimo-verbete` = `{ slug, em }` (componente cliente pequeno).
- Componente cliente no Templo que lê todas as chaves `anubis:progresso:*` e o último verbete, e mostra até dois itens:
  o livro mais recente ("Caibalion · cap. 3 · continuar") e o último verbete. O servidor passa um mapa
  `obra → { titulo, totalCapitulos }` e `slug → titulo` para nomear sem ler arquivos no cliente.
- Nada salvo no aparelho → o painel não aparece.
- Lugar: logo após o cartão do ritual.

## C4 · Natureza do conteúdo

- Campo obrigatório `natureza` no frontmatter de todo verbete (`content/biblioteca/verbetes/*.md`) e de todo livro
  (`textos/*/obra.md`): `historico | filosofico | tradicional | simbolico | pratico`. Uma natureza principal por item.
- Definições (aparecem num "o que é isto?" ao tocar no selo):
  - **HISTÓRICO** — baseado em registros e estudos históricos.
  - **FILOSÓFICO** — conceitos e correntes de pensamento.
  - **TRADICIONAL** — o que uma tradição específica ensina sobre si mesma.
  - **SIMBÓLICO** — interpretação de símbolos e arquétipos.
  - **PRÁTICO** — exercício ou atividade de estudo.
- Teste de conteúdo falha se faltar ou for inválido. `carregar.ts` expõe o campo em `VerbeteResumo` e `ObraResumo`.
- Selo visual pequeno (mesmo estilo dos rótulos `font-titulo tracking-[0.2em] text-brasa` já usados) no verbete,
  na ficha do livro, no cartão de verbete e nos resultados de busca.
- **A classificação inicial dos 12 verbetes e 10 livros é feita por mim e listada para revisão do membro** antes do merge.

## C6 · Filtros na busca

- Na Biblioteca, abaixo da busca, três grupos de filtros como links (query string, sem JS obrigatório):
  **Tipo** (verbete · livro · trecho de livro), **Natureza** (as cinco), **Tradição** (as de `TRADICOES`).
- Filtros combinam com o termo (`?q=vontade&natureza=filosofico`) e funcionam **sem termo**: só filtros → lista
  os **verbetes e livros** que batem, em ordem alfabética. Trechos de livro (~3.300 parágrafos) só entram quando há
  termo de busca; o filtro "trecho" sem termo mostra o convite "digite um termo para buscar dentro dos livros".
- Com termo, ordem por relevância (como hoje) e limite sobe de 20 para 50. *(decisões minhas, após revisão)*
- Tradição filtra verbetes; livros não têm tradição (têm estante) e, com filtro de tradição ativo, saem do resultado.
  Trecho de livro herda a natureza do livro.
- `buscarBiblioteca` ganha um parâmetro de filtros; testes cobrem cada filtro e a combinação.

---

## Deixado para quem constrói

- Componentização exata, nomes de arquivos novos, animação de abertura do painel.
- Desenho do papel (pauta via CSS, textura) dentro da paleta existente.
- Debounce exato e forma do indicador de salvamento.
- Curadoria das frases do Pergaminho e classificação de natureza (com revisão do membro).

## Verificação

- vitest verde, incluindo testes novos (contexto do caderno, filtros, natureza, frases, progresso com `em`).
- Migração aplicada num banco de teste/local e RLS conferida: um segundo usuário não lê nem altera páginas do primeiro.
- Navegador: lápis em celular (375px) e computador; abrir, escrever, trocar de página do app com o painel aberto,
  fechar, reabrir na última página; Nova página na Biblioteca registra o contexto; Levar ao Fórum preenche o editor.
