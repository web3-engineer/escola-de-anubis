# Convites dos membros — design curto

Aprovado em 07/12/2026. Primeira peça antes do Programa de Afiliados, que tem o seu próprio design.

## Por quê

O dono quer espalhar a Escola sem abrir a porta: ela continua só por convite, mas cada membro passa a poder convidar. Hoje só o admin gera convites.

## O que muda

- **Quem convida:** membro que completou o rito (`rito_etapa = 'completo'`) e não está suspenso.
- **Quantos:** 12 por ano do calendário, no fuso de São Paulo. O saldo volta a 12 todo 1º de janeiro e o que sobrou não acumula.
- **O que gasta saldo:** convites criados pelo membro no ano e que foram usados ou ainda podem ser usados. Convite expirado ou cancelado sem uso devolve o saldo.
- **Validade:** 14 dias, como os do admin.
- **Membro suspenso:** os convites dele ainda não usados deixam de valer (`convite_valido` e `usar_convite` passam a recusá-los).
- **Admin:** continua gerando convites sem limite e passa a ver, em Convites, quem criou cada um e, em Membros, quem convidou cada pessoa.
- **Link:** o membro copia um link `/rito/convite?codigo=…` que abre a etapa "O convite" com o código já preenchido. A pessoa ainda confirma 18+ e os princípios.
- **Tela "Meus convites"** no menu ☰: saldo do ano ("restam N de 12 em 2026"), botão para gerar convite com uma nota opcional ("para quem"), lista dos convites do membro com estado (esperando uso até tal dia / usado / expirado / cancelado), botões de copiar o link e de cancelar um convite ainda não usado. O membro não vê o codinome de quem usou o convite dele (decisão do builder: privacidade; ele vê só "usado em tal data").

## Abordagem

Só uma faz sentido: o limite mora no banco. Uma função `security definer` cria o convite do membro numa só transação, travando o perfil (`for update`) para dois pedidos ao mesmo tempo não passarem de 12. Checar só na tela deixaria passar cliques duplos e chamadas diretas ao servidor. Membros não ganham acesso direto à tabela `invites`: listam, criam e cancelam os próprios convites só por funções. A listagem é uma função e não uma regra de RLS porque uma regra entregaria a coluna `usado_por`, e o membro não deve saber quem usou o convite.

A porta aberta (`PORTA_ABERTA=1`) e o resto do rito ficam como estão.

## Fora deste trabalho

- Recompensa por convidar.
- Pedir convite pela página pública (a porta continua sendo o convite).
- Programa de Afiliados (design próprio, a seguir).
