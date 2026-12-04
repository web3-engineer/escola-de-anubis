# Traços místicos ao escrever no rito

## Por quê

Na primeira entrada (o rito), escrever é parte do rito. O dono quer que cada letra digitada vire um traço de uma figura
de geometria sagrada, com um toque psicodélico, mas minimalista e moderno (referências: filmes de John Whitney,
harmonógrafo/espirógrafo, Flor da Vida e Cubo de Metatron se desenhando, moiré, brilho iridescente contido).

## Abordagens

| Caminho | Troca | Decisão |
|---|---|---|
| **SVG traço a traço** | Nítido, leve, mesmo idioma do `Circulo` do rito | **Escolhido** |
| Canvas | Mais solto, porém borrado em telas densas e mais pesado | Descartado |
| 3D | Exagero para algo minimalista | Descartado |

Reação à escrita escolhida pelo dono: **cada letra é um traço** (contra "mandala que respira" e "ondas de cor").

## Como fica

- **Uma figura por etapa**, grande e bem fraca atrás do formulário (não uma por campo):
  convite → estrela de 8 pontas no círculo; credencial (codinome e senha) → Cubo de Metatron; nascimento → Flor da Vida;
  entrar e recuperar → as mesmas figuras, em versão mais simples.
- **Cada caractere digitado desenha o próximo traço; apagar desfaz.** Conta os caracteres de todos os campos de texto da
  etapa; campos de data/hora preenchidos valem alguns traços. Senha conta só o comprimento (nada além do que os pontos já
  mostram). Se houver mais letras que traços, as letras a mais só fazem a cor pulsar.
- **Fechamento:** quando o formulário fica válido (`form.checkValidity()`), os traços que faltam se desenham depressa, a
  figura brilha uma vez e passa a girar muito devagar.
- **Toque psicodélico:** a cor dos traços corre devagar numa faixa estreita dourado → rosa → violeta → dourado; uma
  segunda cópia girada poucos graus, mais fraca, cria um moiré sutil.
- **Menos movimento (prefers-reduced-motion):** traços aparecem sem animação, sem giro, sem troca de cor.
- **Nada muda** nos campos, na validação ou no envio: é uma camada visual, `aria-hidden`, que escuta os eventos `input`
  do formulário por delegação (sem mexer em `Entrada`/`AreaTexto`).

## Restrições

- Paleta da Escola (`--color-ouro`, `--color-brasa`, `--color-bronze`); a faixa rosa/violeta é só um desvio curto.
- Leve no celular: só SVG + CSS/`motion` (já instalado), sem canvas nem bibliotecas novas.
- Sem diferença entre HTML do servidor e do navegador (números arredondados, como em `Circulo`).

## Fica para o construtor

Quantidade exata de traços de cada figura, tempos e curvas das animações, opacidades, tamanhos por tela.

## Extensão: as sete perguntas (aprovada pelo dono)

- Figura: heptagrama (7 pontas, uma por pergunta) no círculo, no mesmo idioma das outras etapas.
- Cada resposta acende o arco da sua ponta e duas cordas simétricas que saem dela; a opção escolhida (0–3) decide a
  corda: lado do heptágono, estrela {7/2}, estrela {7/3} ou raio ao centro. O resultado é um selo próprio de cada pessoa.
  Voltar e trocar a resposta redesenha a ponta.
- Sete respostas: acende o círculo interno, a figura brilha e gira devagar (antes de "Revelar meu Selo").
- Troca de pergunta: dissolve com desfoque leve; escolher uma opção percorre a borda do botão com um fio dourado.
- Menos movimento: só a figura se completa. Respostas, cálculo do capítulo e envio não mudam.
- O desenho da figura vira um componente comum (`FiguraTracos`) usado pelos traços das letras e pelas perguntas.

## Extensão: a revelação do Selo (aprovada pelo dono)

- Figura: o céu da própria pessoa. Roda do zodíaco (círculo em 12 casas com marcas) se desenha junto com o título.
- Cada linha que aparece (Sol, Lua, Ascendente, Nodo Norte) acende o seu ponto na roda: raio do centro até o grau exato
  e um pequeno círculo na ponta. Sem hora de nascimento, sem Ascendente.
- Com o capítulo, os pontos se ligam num polígono (a assinatura do mapa) e surge uma estrela com tantas pontas quanto o
  raio dominante (1: círculo; 2: diâmetro e círculo).
- Depois brilha, gira devagar e muda de cor como nas outras etapas. Menos movimento: figura já completa, sem giro.
- Dados e texto da revelação não mudam.
