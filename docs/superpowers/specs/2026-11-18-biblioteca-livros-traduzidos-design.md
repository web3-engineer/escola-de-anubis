# Biblioteca: livros que só existem em inglês, traduzidos, com leitor em pergaminho e voz

Data: 18/11/2026 · Escola de Anúbis (Next 16 + Supabase + Vercel)

## Intenção

A Escola quer pôr na sua Biblioteca saber oculto que o membro brasileiro não consegue ler: livros esotéricos de domínio público que só existem em inglês e vão além do óbvio. Cada livro é traduzido pela Escola para o português do Brasil e lido dentro do app num leitor com cara de pergaminho, com letra ajustável e narração em voz.

O valor está em três coisas: o acervo ser raro, a tradução ser boa e a leitura ser agradável no celular. Uma tradução ruim ou um leitor cansativo derrubam a proposta, mesmo que tudo "funcione".

## Objetivos

1. Traduzir os 16 livros da primeira leva (marcados com ★ em `docs/biblioteca/acervo-candidatos.md`) em ondas, começando pelos curtos.
2. Montar um leitor de livro: página de pergaminho, A−/A+, sumário por capítulo, "continuar de onde parei", original sob demanda por parágrafo.
3. Montar a narração: voz Leda (Gemini-TTS no Vertex), usando as mesmas credenciais da Zaeon, com destaque do parágrafo lido e avanço automático.
4. Mostrar na Biblioteca as estantes e os livros novos com ficha (autor, ano, resumo, aviso de tradução).

## Fora do escopo

- Os outros 50 livros da lista. Ficam para ondas futuras, com o mesmo fluxo.
- Gerar o áudio dos livros inteiros de antemão.
- Pranchas e ilustrações dos livros. A exceção é a prancha da Tábua Isíaca, que é o próprio objeto do livro. Hieróglifos no meio do texto (Lendas dos Deuses, Magia Egípcia) viram `[hieróglifo]`, sem imagem; a voz pula o marcador. A transliteração do Budge fica no texto. *[minha decisão; a lista de candidatos dizia "imagem" e foi corrigida]*
- Download em PDF ou ePub, e leitura offline.
- Revisão humana integral. A Escola publica com o aviso "tradução da Escola, feita com IA e revisada". A leitura humana fica a cargo do dono, livro a livro, depois de publicado.

## O que não pode acontecer

- **Parágrafo traduzido faltando ou inventado.** A tradução não pode omitir nem acrescentar sentido. O conferente automático bloqueia a publicação.
- **Glossário incoerente** dentro do mesmo livro, por exemplo "Thoth" num capítulo e "Tot" no outro.
- **Áudio virando custo aberto.** Ninguém de fora gera áudio, e um membro não pode disparar centenas de sínteses por minuto.
- **Material protegido entrando por acidente:** prefácio de reedição moderna, apêndice de autor ainda protegido (por exemplo Gilbert Murray), edição posterior a 1930.

## Restrições

- **Dois domínios públicos.** No Brasil, o autor e o tradutor para o inglês morreram antes de 1956. Nos EUA, a edição usada saiu antes de 1931. Sempre traduzir do scan ou do texto da edição original.
- **Crédito ao autor original** em toda ficha (direito moral perpétuo). Massey, Jennings e Gewurz entram com nota editorial; nesta leva, só os que estão marcados com ★.
- **Pilha atual da Escola:**
  - Os textos vivem em `content/biblioteca/textos/<obra>/`: um `obra.md` com os metadados e um arquivo por capítulo, com front-matter YAML e `secoes: [{ancora, original, traducao}]`.
  - São lidos do disco por `lib/biblioteca/carregar.ts`. O `next.config` já inclui `content/**` nas funções da Vercel.
- **Volume.** A leva soma cerca de 1,5 milhão de palavras. Um livro longo não pode virar uma página única: a leitura é por capítulo.
- **Supabase no plano grátis:** 1 GB de armazenamento e 5 GB de tráfego por mês. O áudio precisa ser comprimido e gerado sob demanda.
- **Sem a chave Anthropic na Escola.** A tradução roda aqui, no Claude Code, e não pela API.

## Abordagens consideradas para traduzir

1. **Claude no Claude Code, com workflow de vários agentes. ESCOLHIDA pelo dono.** É a melhor qualidade para prosa esotérica e não precisa de chave nova; é o mesmo caminho dos Cadernos de campo da Zaeon. O custo é volume de tokens da assinatura e horas por onda.
2. **Gemini pelo Vertex da Zaeon, num script local.** Sairia quase de graça, mas o texto fica mais literal e menos fino no estilo.
3. **Script com a API da Anthropic, em lote.** Custaria uns US$ 100–200 no total e precisaria da chave, que a Escola ainda não tem. Fica para ondas futuras, se fizer sentido.

## O desenho

### 1. Fluxo de tradução (fora do app, em `scripts/traduzir/` + workflow)

1. **Obter o original.**
   - Fontes, nesta ordem de preferência: texto limpo do Gutenberg, snapshot do sacred-texts no web.archive.org (o sacred-texts recusa acesso automático direto), e por último o OCR do archive.org (`_djvu.txt`).
   - O texto baixado vai para uma pasta de trabalho, como dado não confiável. Não entra no repositório.
2. **Segmentar.**
   - Um script local limpa o texto: tira o cabeçalho e a licença do Gutenberg, números de página, hifenização de OCR e notas do editor moderno.
   - Divide em capítulos e parágrafos e grava os arquivos de capítulo só com `original`, no formato de hoje.
   - Âncoras: `<capítulo>-<n>` (ex.: `III-14`); em obra com partes, `<parte>.<capítulo>-<n>` (ex.: `2.III-14`). São estáveis para sempre (chave do áudio, links dos verbetes e progresso salvo): uma vez publicadas, não mudam.
   - Obras compostas: cada livreto dos Ecos da Gnose é uma obra própria (`ecos-da-gnose-01-…`), ligada às outras por um campo `serie` e uma `ordem`. O Zohar de Mathers, os Textos Taoístas, os Fragmentos e o Kashf são uma obra só, com partes. *[minha decisão]*
   - Notas de rodapé do autor viram seções próprias `nota-<n>`, ligadas à âncora do parágrafo.
   - Hieróglifos e transliterações ilegíveis no OCR viram `[hieróglifo]` com uma [N. do T.] na primeira ocorrência.
3. **Glossário e guia de estilo** em `docs/biblioteca/glossario.md`.
   - Um glossário comum e uma seção por livro quando preciso.
   - Exemplos: Hórus, Ísis, Osíris, Thoth (manter a forma inglesa conhecida, Tot só em nota), Rá, *ka*/*ba*, "the All" = "o Todo".
   - Português culto atual, sem imitar o século XIX. O tratamento segue o original (tu/vós em falas sagradas).
   - Citações bíblicas pela Almeida antiga (domínio público).
   - As palavras transliteradas ficam como estão, com a forma em português na primeira ocorrência.
4. **Workflow por onda.** Fase A traduz, fase B revisa; um capítulo por agente.
   - **Fase A:** recebe o glossário, o resumo do livro, o capítulo em inglês e o último parágrafo traduzido do capítulo anterior. Preenche `traducao` em cada seção, sem juntar nem quebrar parágrafos.
   - **Fase B:** outro agente compara com o original. Procura omissão, acréscimo, sentido errado, glossário e estilo. Corrige no arquivo e devolve a lista do que mudou.
5. **Conferente automático:** `scripts/traduzir/conferir.ts`, que também roda no vitest sobre todo o conteúdo. Ele verifica:
   - toda seção tem `original` e `traducao` não vazios;
   - a razão de tamanho entre tradução e original fica dentro de uma faixa (por exemplo 0,8–1,8 em caracteres; o construtor calibra nos três textos que já existem);
   - nenhum termo proibido do glossário aparece (lista "não usar");
   - as âncoras são únicas e estão em sequência.

   Um livro só é publicado com o conferente verde.
6. **Ondas.**
   - **Onda 1, curtos, para calibrar glossário, leitor e voz:** Tábua Isíaca (com a prancha), Textos Taoístas, A Comunidade Secreta, Números (Westcott) e os 3 primeiros livretos dos Ecos da Gnose.
   - **Onda 2, médios:** A Virgem do Mundo, Geomancia (Hartmann), Guirlanda de Letras, Magia Egípcia, Hitchcock e A Arte da Síntese.
   - **Onda 3, longos:** Lendas dos Deuses, O Zohar de Mathers, Fragmentos de uma Fé Esquecida, Kashf al-Mahjúb, Atwood e o resto dos Ecos da Gnose.
   - Antes de cada onda, o construtor faz uma conferência de esforço (busca na web e catálogos que respondem) para ver se o título já saiu em português; se saiu, o título sai da onda. A conferência à mão na Estante Virtual e na Biblioteca Nacional fica com o dono e não trava a onda: se ele achar uma edição depois, o livro sai da Biblioteca. *[minha decisão]*

### 2. Metadados do livro (`obra.md`)

Campos que já existem: `titulo`, `autor`, `ano`, `tradutor`, `fonte`, `nota`.

Campos novos:

- `estante`: uma das 8 da lista. As estantes servem só aos livros; as 10 tradições continuam organizando os verbetes. Os textos atuais: Caibalion → Hermetismo, gnose e mistérios; Sefer Yetzirah → Cabala, número e cor; Liber AL → Magia e adivinhação. *[minha decisão]*
- `serie` e `ordem` (opcionais): agrupam obras de uma série, como os Ecos da Gnose;
- `resumo`: 2–3 frases, o "por que" da lista;
- `edicao`: qual edição foi usada e o motivo, por exemplo "2ª ed. 1906; a 3ª é de 1931";
- `aviso_editorial` (opcional): para Massey, Jennings e Gewurz;
- `paginas_aprox`.

`listarObras` passa a devolver `estante` e `resumo`. A Biblioteca mostra os livros agrupados por estante.

### 3. Leitor

- **Rotas:** `/biblioteca/textos/[obra]` vira a ficha com o sumário (lista de capítulos e "continuar de onde parei"), e a leitura vai para `/biblioteca/textos/[obra]/[cap]`. Âncoras `#III-14` continuam funcionando. Os três textos atuais (Caibalion, Liber AL, Sefer Yetzirah) passam a usar o mesmo leitor.
- **Pergaminho:**
  - Fundo creme envelhecido e tinta sépia escura, feitos em CSS (gradientes e ruído leve, sem imagem pesada), dentro da moldura escura do app.
  - Usa as fontes da Escola: `font-leitura` no texto e `font-titulo` nos títulos.
  - Bom contraste: a meta é AA.
- **A−/A+:** 5 níveis (cerca de 16–26 px), guardados em `localStorage` e aplicados antes da pintura para não piscar.
- **Original sob demanda:** tocar no parágrafo (ou num ícone discreto) abre o original em inglês logo abaixo, em tipo menor. No desktop, um interruptor "ver original ao lado" mostra as duas colunas, como o leitor de hoje.
- **Progresso:** a última âncora lida de cada obra fica em `localStorage`, e o sumário oferece "continuar de onde parei". Não grava no banco nesta etapa.
- **Navegação:** capítulo anterior e próximo no fim de cada página. O sumário fica acessível pelo topo.

### 4. Voz

- **Servidor:**
  - `lib/voz/gemini-tts.ts` e `lib/voz/credenciais.ts` adaptados da Zaeon (`lib/voice/gemini-tts.ts` e `lib/ai/vertex-credentials.ts`).
  - Voz Leda, modelo por `GEMINI_TTS_MODEL` (padrão o da Zaeon) e envs `GOOGLE_*` copiadas do `.env` da Zaeon para a Vercel da Escola. O dono já autorizou o uso das credenciais.
- **Rota `GET /api/voz/[obra]/[ancora]`:**
  1. Exige membro logado com o rito completo.
  2. Monta o texto da seção a partir do conteúdo, nunca a partir do que o cliente manda.
  3. Procura no bucket privado `voz` a chave `<obra>/<ancora>-<hash do texto+voz>.mp3`.
  4. Se existe, responde com uma URL assinada (ou faz stream).
  5. Se não existe, sintetiza, comprime para MP3 mono de cerca de 32–48 kbps, grava no bucket e devolve.
  - Seções longas (acima do limite do TTS, cerca de 4 mil caracteres) são divididas por frase e concatenadas antes de comprimir.
  - O hash na chave faz uma tradução corrigida gerar áudio novo sozinha.
- **Espaço e tráfego (plano grátis, decidido pelo dono):**
  - Tabela `voz_cache` (chave, obra, âncora, bytes, criado_em, ultimo_uso) espelha o bucket.
  - Teto de cerca de 700 MB. Ao gravar um áudio novo passando do teto, os arquivos de `ultimo_uso` mais antigo são apagados até voltar a uns 600 MB. Um trecho apagado é gerado de novo se alguém der play.
  - Tráfego: a rota soma os bytes servidos no mês (tabela simples por mês). Perto de 4,5 GB, a rota passa a responder "use a voz simples" e o cliente cai na voz do navegador até o mês virar.
  - Quando a escuta crescer, a saída é o Supabase Pro (só trocar o plano; os tetos viram configuração por env).
- **Limites:**
  - Cada membro pode pedir no máximo N sínteses novas por minuto e M por dia. Cache não conta; o construtor escolhe N e M (sugestão: 20/min e 600/dia).
  - Os limites são guardados numa tabela no Supabase, e a rota responde 429 com uma mensagem da Escola.
- **Cliente:**
  - Barra de áudio fixa embaixo: play/pause, parágrafo anterior/próximo e velocidade (1×, 1,25×, 1,5× via `playbackRate`).
  - O parágrafo em leitura fica destacado e a página rola até ele.
  - Ao terminar um parágrafo, toca o próximo; o seguinte já é pedido com antecedência. No fim do capítulo, a leitura para e oferece o próximo capítulo.
- **Reserva:** se a rota falhar, a voz do navegador (`speechSynthesis`, pt-BR) lê o mesmo parágrafo, com um aviso discreto de que é a voz simples.

### 5. Biblioteca

A seção de textos vira "Livros", agrupada por estante. Cada cartão mostra título, autor, ano, estante e resumo. A busca atual (verbetes) passa a encontrar livros pelo título e pelo resumo; não procura dentro do texto nesta etapa.

## Decidido pelo dono

- Lista e primeira leva: os 16 marcados com ★.
- Tradução pelo Claude aqui, com workflow de vários agentes.
- A voz usa as credenciais da Zaeon (Leda, Gemini-TTS no Vertex).
- O visual é de pergaminho, com tamanho de letra ajustável e narração por áudio, "semelhante à Zaeon".
- O áudio fica no Supabase grátis, com teto e limpeza dos trechos menos ouvidos, e a voz do navegador quando o tráfego do mês acabar.

## Decidido por mim (o dono pode trocar)

- Ondas: curtos primeiro.
- Leitura por capítulo, com a tradução como texto principal e o original sob demanda.
- Áudio gerado sob demanda por parágrafo e guardado no Supabase, com a voz do navegador como reserva.
- Progresso e tamanho de letra guardados no aparelho, não no banco.
- O aviso "tradução da Escola, feita com IA e revisada" segue o padrão dos textos atuais.

## Deixado ao construtor

- Os detalhes do CSS do pergaminho, dentro das cores e fontes da Escola.
- A biblioteca de compressão MP3 (uma em JS puro que rode na função da Vercel) e a taxa exata.
- A faixa de tamanho do conferente, calibrada nos três textos atuais.
- Os números exatos dos limites de voz.
- Como montar o workflow: tamanho dos lotes e quantos capítulos por agente, dentro da regra "um capítulo, ou parte dele, por agente na fase A e outro na fase B".
