# Árvore de nascimento

Um segundo mapa, da cabala hermética, discreto no perfil (`/perfil` → "Árvore de nascimento", página `/selo/arvore`) e aceso porta a porta pelo Caminho do Desperto. Só o dono vê. Sem migração: usa `charts` e `birth_data`.

| Porta | Acende |
|---|---|
| 1 | Malkhut + letra do mês hebraico |
| 2 a 5 | Yesod (Lua), Hod (Mercúrio), Netzach (Vênus), Tiferet (Sol) |
| 6 | Gevurah (Marte) e Chesed (Júpiter) |
| 7 | Binah (Saturno), Chokhmah, Keter + o Nome |

- Vale a porta **alcançada**: quem o rito pôs adiante já encontra as anteriores acesas. O apagado nem é enviado ao navegador.
- **Origens:** planetas, caminhos e arcanos da Golden Dawn (fim do séc. XIX, tabelas do *777*); letra, signo e mês do Sefer Yetzirah, cap. 5; trigramas dos 72 Nomes de Êxodo 14:19–21 (o teste os deriva do texto); uso no nascimento e grafia de Lenain (1823), a partir de 0° de Áries. A divisão em sete portas é convenção da Escola.
- **Calendário hebraico:** `Intl` do JavaScript, sem biblioteca; o dia vira ao pôr do sol do lugar.
- **Sem a hora:** mostra as duas possibilidades quando o mês, o quinário ou o signo mudava naquele dia, e não acende caminho incerto.
- **Fora, de propósito:** numerologia e gematria do nome (pedem nome civil), anjo do dia e da hora (invenção declarada de Lenain), Urano, Netuno e Plutão na Árvore (sem consenso), porção da Torá.
- Prévia local: `/dev/arvore?porta=1..7&hora=nao&data=AAAA-MM-DD`.

## A cena (pedido do dono: mais magia, energia entre os pontos, tudo aos poucos)

- Ao abrir, um cometa sobe de esfera em esfera e cada uma se acende (no máximo 3,6 s). Depois a câmera vai à luz mais nova.
- Faíscas correm pelos caminhos acesos, mais fortes nos caminhos da pessoa. Com uma esfera escolhida, a energia corre para ela.
- A leitura vem em momentos (a esfera, o céu da pessoa, a prática), trocados com fade; cada parágrafo chega depois do outro. Tocar numa esfera apagada diz em que porta ela se acende, sem dizer o nome.
- `lib/arvore/energia.ts` (luz em canvas e câmera), `components/arvore/ArvoreViva.tsx` (SVG, foco e momentos), `montarArvore` no servidor. Fora da tela, o laço para. Com menos movimento, tudo aparece pronto.
