# Esteira de tradução dos livros

Leve um livro do original em inglês até a Biblioteca. Desenho: `docs/superpowers/specs/2026-11-18-biblioteca-livros-traduzidos-design.md`.

## 0. Antes de começar

- **Português:** confira se o título já saiu em português (busca na web e nos catálogos que respondem). Se já saiu, anote em `docs/biblioteca/acervo-candidatos.md` e o livro sai da onda.
- **Edição:** use a edição certa, anterior a 1931, sem prefácio moderno.
- **Pasta de trabalho:** `.superpowers/traducao/<obra>/`, ignorada pelo git. O original baixado é dado não confiável e nunca entra no repositório.

## 1. Original limpo

Baixe o texto, nesta ordem de preferência:

1. o Gutenberg (`.txt`);
2. um snapshot do sacred-texts no web.archive.org;
3. o `_djvu.txt` do archive.org.

Depois, à mão ou com `lib/traduzir/limpar.ts`, escreva `.superpowers/traducao/<obra>/original.md`:

- Tire o cabeçalho e a licença do Gutenberg (`tirarGutenberg`), a hifenização de fim de linha (`juntarHifenizacao`), os números de página, os cabeçalhos corridos e o prefácio do editor moderno.
- Cada capítulo começa com `### Título em inglês`. Em obra com partes, fixe o prefixo da âncora: `### [2.III] Título`.
- Os parágrafos ficam separados por uma linha em branco.
- Nota do autor: um parágrafo começando com `[nota N]`, onde N é único no livro inteiro.
- Hieróglifo impresso no meio do texto vira `[hieróglifo]`.

## 2. Segmentar

```bash
NODE_NO_WARNINGS=1 node scripts/traduzir/segmentar.mjs .superpowers/traducao/<obra>/original.md <obra>
```

O script grava `content/biblioteca/textos/<obra>/NN.md` com o original e a tradução vazia. Depois escreva o `obra.md` à mão, com estes campos:

| Campo | Observação |
|---|---|
| `titulo` | |
| `autor` | |
| `ano` | |
| `tradutor` | só se o original já for uma tradução para o inglês |
| `fonte` | |
| `nota` | padrão: "Original em domínio público. Tradução da Escola (feita com IA e revisada), não oficial." |
| `estante` | |
| `resumo` | |
| `edicao` | |
| `paginas_aprox` | |
| `aviso_editorial` | opcional |
| `serie` / `ordem` | opcionais |
| `imagem` | opcional |

## 3. Fase A: traduzir (um agente por capítulo)

**O agente recebe:**

- este guia;
- `docs/biblioteca/glossario.md`;
- o `resumo` da obra;
- o caminho do capítulo (`content/biblioteca/textos/<obra>/NN.md`);
- o último parágrafo traduzido do capítulo anterior, se houver.

**Ele grava** `.superpowers/traducao/<obra>/NN.a.json` no formato:

```json
{ "__titulo": "Título do capítulo em português", "I-1": "tradução…", "I-2": "…" }
```

**Regras:**

- Uma entrada por âncora, todas as âncoras do capítulo, nenhuma inventada.
- Sem juntar nem dividir parágrafos.
- Sem markdown além de *itálico* para palavras estrangeiras.
- O agente não edita o arquivo do capítulo.

Depois:

```bash
NODE_NO_WARNINGS=1 node scripts/traduzir/aplicar.mjs <obra> NN .superpowers/traducao/<obra>/NN.a.json
```

## 4. Fase B: revisar (outro agente por capítulo)

**O agente recebe:**

- o glossário;
- o capítulo já com original e tradução.

**Ele compara cada parágrafo e procura:**

- omissão;
- acréscimo;
- sentido errado;
- termo fora do glossário;
- português truncado ou literal demais.

**Ele grava:**

- `.superpowers/traducao/<obra>/NN.b.json`: só as âncoras corrigidas, com a tradução inteira nova;
- `NN.b.md`: uma linha por correção, com o motivo.

Depois aplique com `aplicar.mjs`, usando `NN.b.json`.

## 5. Conferir e publicar

```bash
npx vitest run lib/biblioteca/conteudo.test.ts
```

- O conferente aponta seção vazia, tamanho fora da faixa, termo proibido e âncora repetida. Um problema volta para a fase B, só nas âncoras apontadas, no máximo 2 vezes.
- Leia 3 seções por obra comparando com o original.
- Build, deploy (com `git status` limpo: o `vercel deploy` sobe a pasta local, não o git) e push.
