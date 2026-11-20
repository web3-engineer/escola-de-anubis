# Biblioteca: estante com livros de capa real — desenho

## Intenção
Hoje a Biblioteca mostra os livros como cartões de texto. O dono quer que pareçam livros de verdade numa estante, como na biblioteca do Zaeon, com capas reais de edições antigas.

## Metas
- Cada livro aparece em pé numa prateleira, com capa real quando existir.
- Passar o mouse ou tocar levanta e gira o livro, mostrando a capa de frente.
- A ficha do livro mostra a capa grande e o crédito da imagem.

## Não metas
- Não mexe no leitor, nas traduções nem na voz.
- Sem capas "inventadas" passando por reais: onde não há capa de edição antiga utilizável, a capa é desenhada pela Escola e isso não é escondido.

## Restrições
- Só imagens de edições anteriores a 1931, em domínio público, com o item de origem registrado (archive.org).
- Imagens leves: webp de até ~700 px de largura em `public/capas/`.
- Respeita `prefers-reduced-motion`: sem giro, só realce.

## Abordagens consideradas
1. **Capas reais + capa desenhada onde faltar (escolhida pelo dono).** Parece livro de verdade e não deixa buraco na estante.
2. Todas desenhadas por nós: consistente, mas não parece livro real.

## Decisões
- Dados: `obra.md` ganha `capa` (caminho em `public/capas/`), `capa_fonte` (link do item de origem) e `capa_cor` (cor da lombada). Sem `capa`, entra a capa desenhada.
- A lombada é gerada (cor da capa, título vertical, autor); os arquivos só têm a capa da frente.
- Livro 3D em CSS puro (perspectiva e `rotateY`), sem biblioteca nova.
- No celular, grade de 2 colunas com inclinação fixa; sem hover.
- A ficha mostra a capa e "Capa: edição de <ano>, via archive.org" com link.

## Fica para o construtor
Ajuste fino de proporção, sombras e textura da madeira; limpeza de carimbos de biblioteca nas capas escaneadas.
