# Nova identidade visual — design

Projeto 1 de 2. O projeto 2 (Programa de Afiliados com a API da Shopee, e Hotmart depois) tem o seu próprio design.

## Intenção

O dono da Escola desenhou (com mockups de celular) a cara que quer para o app: logo nova, cabeçalho com a logo ao centro,
uma ilustração grande no topo de cada página, listas e cartões com ícone dourado de traço fino e seta. Ele quer o
conceito reproduzido ao máximo nas páginas Templo, Biblioteca e Loja, e a nova logo em todo o app.

Mockups (referência visual; as ilustrações saem deles):
`/private/tmp/claude-501/-Users-donmartinez-Documents-Projects-nosync-escola-de-anubis--claude-worktrees-noobs-corrections-pack-45390b/a58913f2-168e-476a-8ed4-6e55d0b4d959/images/`
- `1.png` — logo (1254×1254, dourado sobre preto)
- `2.webp` — Biblioteca · `3.webp` — Loja · `4.webp` — Afiliados (projeto 2) · `5.webp` — Templo (740×1600 cada)

## Regra do dono (anti-objetivo principal)

**Nada de "em breve", nada incompleto em produção.** Todo item que aparece leva a algo que existe e funciona. Se algo não
puder ser entregue completo, fica de fora e vai para a lista de pendências (fim deste documento). Qualidade de produção.

## Objetivos

1. Logo nova no app inteiro (cabeçalho, barra lateral, ícones do PWA, favicon).
2. Cabeçalho do celular como no mockup: ☰ à esquerda, logo + "ESCOLA DE ANÚBIS" ao centro, 🔍 à direita.
3. Barra inferior com ícones de traço fino: Templo, Oráculo, Biblioteca, Fórum, Loja.
4. Topo das páginas Templo, Biblioteca e Loja no padrão do mockup (título espaçado, subtítulo itálico, filete, ilustração).
5. Templo: cartões Meu Mapa Astral, Fase da Lua, Calendário Esotérico e o cartão Hoje; duas páginas novas (Lua, Calendário).
6. Biblioteca: lista com ícones (Livros, Textos, Cursos, Vídeos), só com o que existe.
7. Loja: grade de cartões de categoria com arte, filtrando a vitrine.

## Não-objetivos

- Afiliados (projeto 2). A aba Afiliados só entra na barra quando o programa funcionar.
- Mudar Oráculo, Fórum, Selo, rito, admin além do cabeçalho/barra/logo.
- Gerar ilustrações novas (não há gerador de imagens; usamos recortes dos mockups).
- Mudar dados, banco ou migrações. Este projeto é só interface + conteúdo estático.

## Restrições

- Next.js 16.4 App Router (ler `node_modules/next/dist/docs/` antes de usar APIs), React 19, Tailwind, motion.
- Fontes atuais: Cinzel (`font-titulo`), Cormorant Garamond (`font-leitura`), Alegreya Sans. Cores: `ouro`, `bronze`,
  `pergaminho`, `cinza`, `noite`, `carvao`, `sangue`, `brasa`.
- Celular primeiro (320px a 430px), safe-area do iPhone, e o desktop (barra lateral `md:`) continua funcionando.
- Acessibilidade: ícones `aria-hidden`, links com nome, menu com foco preso e Esc para fechar, `prefers-reduced-motion`.
- Testes Vitest existentes continuam passando; tsc e eslint limpos.

## Abordagens consideradas

- **Ilustrações**: (a) recortar dos mockups — escolhido: é a arte que o dono aprovou; 740px de largura fica nítido no
  celular e um pouco suave no computador; (b) pedir os originais ao dono — melhor qualidade, mas bloqueia; (c) desenhar em
  SVG — não reproduz o conceito pictórico. Se o dono mandar originais, basta trocar os arquivos.
- **Logo**: (a) PNG com o preto convertido em transparência — escolhido, fiel ao traço; (b) vetorizar à mão — perde a
  textura de folha de ouro.
- **Templo**: (a) substituir o conteúdo atual pelo do mockup; (b) topo do mockup + conteúdo atual abaixo — escolhido
  (decisão do dono não contestada): nada do que existe se perde.

## O design

### Logo e ícones
- Gerar a partir de `1.png` (script com `sharp`, guardado em `scripts/`): versão com alfa (luminância → transparência,
  mantendo o dourado), recortada justa, em `public/marca/logo.webp` (e um tamanho menor para o cabeçalho).
- Ícones do PWA (`public/icones/*`) e `app/favicon.ico` refeitos com a logo sobre fundo `noite`, com margem para o
  ícone "maskable".

### Cabeçalho (celular)
- Fixo no topo, fundo `noite` com desfoque, respeita safe-area. ☰ | logo + "ESCOLA DE ANÚBIS" (Cinzel, espaçado) | 🔍.
- Substitui os botões redondos atuais do topo (lápis, sino, sacola, inicial do perfil).
- ☰ abre uma gaveta lateral com: Meu Selo, O Caminho, A Balança, Caderno (abre o caderno, como o lápis faz hoje),
  Avisos (com o número de não lidos), Perfil e privacidade, Alquimia Real (só para quem tem acesso, como hoje).
  Quando há aviso não lido, o ☰ mostra um ponto dourado.
- 🔍 leva a `/biblioteca` com o campo de busca focado.
- O título de cada página fica abaixo do cabeçalho, no próprio conteúdo.

### Desktop
- A barra lateral continua; o texto "Escola de Anúbis" no topo dela vira a logo + nome. Os itens do ☰ que já estão na
  barra lateral continuam lá; não há ☰ no desktop. A busca 🔍 e o lápis continuam no canto de cima.

### Barra inferior (celular) e itens principais
- Templo, Oráculo, Biblioteca, Fórum, Loja. Ícones novos de traço fino como no mockup (templo com colunas, olho,
  livro aberto, duas pessoas, sacola). Ativo em `ouro`, rótulo em Cinzel maiúsculo pequeno.
- Selo sai da barra e vai para o ☰ (no desktop continua na barra lateral).

### Padrão de topo de página
- Componente reutilizável: título em maiúsculas com espaçamento largo, subtítulo em itálico (Cormorant), filete dourado
  curto, ilustração em largura total do conteúdo, com degradê para o fundo nas bordas (para não ter "caixa" de imagem).
- Imagens servidas com `next/image`, prioridade só na ilustração do topo.

### Templo (`/templo`)
- Topo: "TEMPLO" / "Céu, Tempo e Consciência." / ilustração do templo (recorte do `5.webp`). A saudação atual
  ("Boa noite, Nome.") fica logo abaixo do topo.
- Três cartões horizontais com arte à esquerda, texto à direita e seta:
  - **Meu Mapa Astral** → `/selo`. Texto: "Descubra sua identidade cósmica, os ciclos da sua alma e seus potenciais."
  - **Fase da Lua** → `/templo/lua`. Mostra "A lua agora: <fase>" calculado por `luaDoDia`.
  - **Calendário Esotérico** → `/templo/calendario`.
- Cartão **Hoje, <dia> de <mês>**: Arcanjo do dia, Influência planetária (planeta + palavras-chave), Fase lunar
  (fase + palavras-chave). Dia no fuso America/Sao_Paulo.
  - Correspondência tradicional dos dias da semana (Heptameron): domingo Sol/Miguel, segunda Lua/Gabriel, terça
    Marte/Samael, quarta Mercúrio/Rafael, quinta Júpiter/Sachiel (Tzadkiel), sexta Vênus/Anael, sábado Saturno/Cassiel.
- Abaixo, todo o conteúdo atual do Templo, na ordem atual.

### Página Fase da Lua (`/templo/lua`) — nova
- Fase atual, signo da Lua, % de iluminação, o desenho da Lua (componente `Lua` existente).
- Texto da fase: o que a fase pede, práticas e rituais apropriados (8 fases, conteúdo escrito por nós, no tom da Escola,
  sem promessas de efeito).
- Próximas fases principais (nova, crescente, cheia, minguante) com data, calculadas com a mesma biblioteca de astronomia
  já usada no app.

### Página Calendário Esotérico (`/templo/calendario`) — nova
- Os próximos 7 dias: data, planeta regente, arcanjo, palavras-chave e a fase da Lua de cada dia; o dia de hoje
  destacado.
- Mudanças de fase da Lua nos próximos 30 dias.
- Texto curto explicando a tradição dos regentes dos dias.

### Biblioteca (`/biblioteca`)
- Topo: "BIBLIOTECA" / "Estudos, livros e documentos da Tradição." / ilustração (recorte do `2.webp`).
- Lista com ícone, título em maiúsculas, subtítulo itálico, seta e filete entre itens:
  - **Livros** — "Obras essenciais e raras." → âncora da seção de estantes na própria página.
  - **Textos** — "Artigos, ensaios e traduções." → seção de tradições/verbetes (âncora).
  - **Cursos** — "Aulas, ciclos e formações." → seção "Cursos e leituras" do Fórum. **Só aparece se houver pelo menos
    um módulo publicado com tipo `curso`.**
  - **Vídeos** — "Aulas, reflexões e transmissões." → vídeos do canal no Fórum. **Só aparece se houver vídeos.**
- Abaixo: busca, filtros, tradições e estantes, como hoje.

### Loja (`/loja`)
- Topo: "LOJA DA ESCOLA" / "Objetos, livros e instrumentos para a sua prática." / ilustração (recorte do `3.webp`).
- Grade 2 colunas de cartões arredondados com arte, nome em maiúsculas, subtítulo itálico e seta. Um cartão por
  **categoria que tem produto publicado**, na ordem dos produtos. Arte e subtítulo conhecidos para Livros, Baralhos,
  Amuletos, Cristais, Incensos, Elixires (recortes do `3.webp`); outras categorias usam um ornamento dourado e o
  número de produtos como subtítulo.
- Tocar num cartão filtra a vitrine abaixo pela categoria (estado na URL, `?categoria=`), com opção "Todas".
- Vitrine, detalhe do produto e aviso sobre links de parceiros continuam como hoje.

## Respostas e decisões do construtor (após a revisão)
- **Fonte de Cursos e Vídeos**: tabela `estudo_modulos` (migração `20261127120000_estudos_forum.sql`, `tipo in
  ('curso','leitura','video','transmissao')`, filtrada por `publicado`) via `lib/estudos/consultas`; vídeos do canal via
  `lib/estudos/youtube`. Ambos aparecem no Fórum para todo membro. A Biblioteca usa as mesmas consultas para decidir se
  mostra as linhas; os links vão para âncoras no Fórum (`/forum#cursos`, `/forum#videos`), que ganham esses `id`.
- **Recortes**: só a área da pintura, sem título, cartão, barra de status ou rótulo do mockup. Onde a pintura encosta em
  texto, corta antes e usa degradê/máscara na borda. A arte dos cartões do Templo (roda zodiacal, lua, calendário) e da
  Loja também é recortada dos mockups (`5.webp` e `3.webp`). *(decisão do construtor)*
- **Categorias da Loja**: casamento sem acento, sem caixa e aceitando singular/plural ("Cristal" = "Cristais"). O
  `?categoria=` leva o nome como está no produto. *(decisão do construtor)*
- **Lua e dias**: o cartão Hoje e a página da Lua usam o instante atual; o Calendário usa o meio-dia de cada dia em
  America/Sao_Paulo; "hoje" é sempre o dia em America/Sao_Paulo. *(decisão do construtor)*
- **🔍**: `/biblioteca?buscar=1` foca o campo de busca que já existe (componente `Busca`). *(decisão do construtor)*
- **Botões antigos do topo**: no celular, lápis/sino/perfil vão para o ☰ (o Caderno abre pelo mesmo contexto que o lápis
  usa); a sacola sai porque a Loja está na barra. No desktop, o lápis continua no canto e a sacola sai (Loja está na
  barra lateral). Testes que dependam desses botões são atualizados. *(decisão do construtor)*
- **Item ativo**: em `/selo` nenhum item da barra inferior fica ativo; o item "Meu Selo" do ☰ fica marcado.

## Deixado para quem constrói
- Coordenadas exatas dos recortes, tamanhos e degradês.
- Desenho exato dos ícones de traço fino.
- Texto das 8 fases e palavras-chave dos planetas (tom da Escola, revisados contra a tradição).
- Estrutura de componentes e testes.

## Lista de pendências (não entra neste projeto)
- **Áudios na Biblioteca**: não há áudio gravado (a narração é a voz do navegador). Volta quando houver gravações.
- **Ilustrações em alta resolução**: os recortes têm 740px de largura; originais maiores deixariam o desktop mais nítido.
- **Afiliados**: projeto 2.
