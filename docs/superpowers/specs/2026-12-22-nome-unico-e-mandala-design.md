# Nome único e mandala do rito

Pedido do dono em 2026-12-22: pedir codinome e depois "como quer ser chamado" é contraintuitivo; e falta a sensação antiga de preencher os campos e ver o fundo se animar.

## Nome único

- Um cartão só: "Como quer ser chamado na Escola?". O que se escreve ("Iara Luz") é `nome_exibicao`; normalizado ("iara.luz") é o `codinome`, com que a pessoa entra. Na entrada valem os dois jeitos de escrever. **Sem migração de banco.**
- Substitui a decisão de 2026-11-18 de manter o codinome privado: para quem entra a partir daqui, o nome público é também metade da credencial. A senha e o limite de tentativas continuam os mesmos.
- O nome passa a ser único entre os novos (a unicidade é a do codinome).
- Quem já é membro entra como sempre: um codinome válido não muda ao ser normalizado. Ao refazer o nascimento, pode trocar o nome que a tribo vê; o de entrada não muda.
- O cartão do nome só aparece no nascimento para quem começou o rito antes desta mudança e ainda está sem nome.

## Mandala

- `lib/rito/mandala.ts`, desenhada no mesmo canvas da roda (`FundoRito`), que continua igual. Cada cartão tem a sua camada: princípios (anel), nome (doze pétalas), senha (pétalas de trás; quadrados e triângulos ao repetir), dia (a órbita, em volta inteira), hora (24 raios), cidade (horizonte), perguntas (o lótus que liga tudo).
- Cada letra desenha em quatro pontos opostos, para aparecer em volta do cartão também no celular. Apagar desfaz. Seguir completa a camada.
- Com menos movimento, aparece pronta, sem animação.

Prévia local: `/dev/rito?etapa=convite|credencial|nascimento|perguntas`.
