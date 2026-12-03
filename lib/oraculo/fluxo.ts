import type { Evento, Resultado } from "./motor";

/**
 * Consome um turno do Oráculo e repassa cada evento a `enviar`.
 *
 * Se a pessoa saiu (recarregou, fechou a aba) antes de qualquer escrita, encerra o gerador (o que também aborta o
 * stream do Claude) e devolve `null`: nada foi feito no app, então nada se guarda, como antes. Depois de uma
 * escrita, segue até o fim mesmo sem ninguém ouvindo, para a rota guardar o turno (ou o `ErroComTurno`). Assim os
 * selos voltam ao recarregar e uma nova pergunta não repete a escrita às cegas.
 */
export async function consumirTurno(
  gerador: AsyncGenerator<Evento, Resultado>,
  enviar: (e: Evento) => void,
  conectado: () => boolean,
): Promise<Resultado | null> {
  let escreveu = false;
  let passo = await gerador.next();
  while (!passo.done) {
    if (passo.value.tipo === "acao") escreveu = true;
    enviar(passo.value);
    if (!escreveu && !conectado()) {
      await gerador.return(undefined as never);
      return null;
    }
    passo = await gerador.next();
  }
  return passo.value;
}
