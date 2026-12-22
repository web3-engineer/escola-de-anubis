# O rito revelado

Aprovado pelo dono em 2026-12-21, a partir de uma prévia clicável. Conceito, nas palavras dele: "Tudo tem que ser revelado para o usuário, não jogado na tela."

## O que muda

1. **Abertura.** "Iniciar o rito" apaga a tela; caem hieróglifos dourados (chuva) e uma roda geométrica se desenha com os signos e o Olho de Hórus. Cerca de 6 s, com "Pular". Com movimento reduzido, vai direto aos cartões. Quem chega por link de convite vê um limiar com o mesmo botão.
2. **Um cartão por vez.** Sem etapas numeradas, sem lista de passos, sem barra. A roda fica ao fundo e acende um ponto por resposta. Ordem: (código, só com a porta fechada) → 18 anos e princípios → codinome → senha → como quer ser chamado → data → hora → cidade → perguntas.
3. **Revelação.** Sol, Lua, Ascendente, missão, raio e capítulo, um a cada toque. No fim, o Selo inteiro.
4. **Frase de recuperação** depois da revelação; em seguida, **instalar o app**; em seguida, o Templo.
5. **Instalar o app** nunca mais aparece por cima da tela. É o último passo do rito e, para quem não instalar, um aviso comum no sino, que leva a `/instalar`. Quem já é membro e ainda não instalou também recebe esse aviso, uma vez só.
6. **Perguntas no admin** (`/admin/perguntas`): textos, respostas, capítulos, ordem, adicionar, remover, prévia. São 3 de fábrica.

## Decisões

- Codinome e senha ficam no começo: sem conta não há onde guardar o nascimento com segurança.
- As 3 de fábrica saem das 7 anteriores. "Encontrar a minha Verdadeira Vontade" passa a apontar para os capítulos 5 e 6: só com a escolha das três, ninguém cairia no capítulo 6. O admin avisa quando uma edição deixa um capítulo impossível, sem bloquear.
- As perguntas ficam em `config` (chave `rito_perguntas`, JSON validado); sem valor ou com valor inválido, valem as de fábrica. **Sem migração de banco.**
- Se as perguntas mudarem enquanto alguém responde, o servidor recusa e a pessoa responde às novas.
- Frase inicial: antes só se gerava com o rito incompleto. Agora também com o rito completo, se a conta tem menos de 24 h e nunca teve frase. Fora disso, só em Minha conta, com a senha. Ao completar o rito fica um aviso "Guarde uma frase de recuperação", que é marcado como lido quando ela é gerada.
- O aviso de instalar usa o tipo `comunicado`: os outros tipos têm limite de um por dia e colidiriam com o da frase.
- Hieróglifos são traçados, não texto: muitos celulares não têm a fonte.
- Os traços que respondiam a cada letra saem dos cartões do rito (competiriam com a roda); a roda brilha a cada letra. Seguem em Entrar e Recuperar.
- Quem já é membro não refaz o rito e mantém o capítulo.

## Alternativas descartadas

- Rito numa rota só, com tudo no navegador: perderia o progresso ao recarregar e guardaria o nascimento fora da conta. Ficam as rotas atuais, que já sabem retomar.
- Vídeo na abertura: pesado no celular e não segue o tema claro. Canvas.
- Tabela nova para perguntas: exigiria migração sem ganho.
