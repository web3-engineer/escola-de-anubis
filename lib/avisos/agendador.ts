export type Tarefa = { nome: string; executar: (agora: Date) => Promise<unknown> };

/** Próximo horário cheio do intervalo (a cada 15 min: :00, :15, :30, :45), sempre depois de `agora`. */
export function proximaRodada(agora: Date, cadaMin: number): Date {
  const passo = cadaMin * 60_000;
  return new Date((Math.floor(agora.getTime() / passo) + 1) * passo);
}

function mensagem(e: unknown): string {
  if (e instanceof Error) return e.message;
  // Erros do Supabase são objetos simples com `message`.
  if (typeof e === "object" && e !== null && "message" in e) return String(e.message);
  return "erro desconhecido";
}

/** Roda uma vez cada tarefa, em ordem. Uma falha não impede as outras; devolve os nomes das que falharam. */
export async function rodarTarefas(tarefas: Tarefa[], agora: Date): Promise<string[]> {
  const falhas: string[] = [];
  for (const t of tarefas) {
    try {
      await t.executar(agora);
    } catch (e) {
      falhas.push(t.nome);
      console.error(`Tarefa ${t.nome} falhou:`, mensagem(e));
    }
  }
  return falhas;
}

/**
 * Embrulha uma tarefa diária: roda na primeira rodada a partir de `horaUtc` e só de novo no dia seguinte. A marca fica na
 * memória: quando o processo sobe, a tarefa roda uma vez (cobre um dia perdido), então ela precisa aguentar repetição.
 * Se lançar erro, tenta de novo na próxima rodada.
 */
export function umaVezPorDia(horaUtc: number, executar: Tarefa["executar"]): Tarefa["executar"] {
  let feita: number | undefined;
  return async (agora) => {
    const vez = Math.floor((agora.getTime() - horaUtc * 3_600_000) / 86_400_000);
    if (vez === feita) return;
    await executar(agora);
    feita = vez;
  };
}

/**
 * Repete as tarefas nos horários cheios, sem sobrepor rodadas. Se uma rodada passar de `limiteMs`, chama `aoTravar`
 * (em produção o processo sai e o Docker o levanta de novo). Devolve a função que para o agendador.
 */
export function iniciarAgendador(o: { tarefas: Tarefa[]; cadaMin: number; limiteMs: number; aoTravar: () => void }): () => void {
  let parado = false;
  let relogio: ReturnType<typeof setTimeout> | undefined;

  function marcar() {
    if (parado) return;
    const agora = new Date();
    relogio = setTimeout(rodada, proximaRodada(agora, o.cadaMin).getTime() - agora.getTime());
  }
  async function rodada() {
    const limite = setTimeout(o.aoTravar, o.limiteMs);
    await rodarTarefas(o.tarefas, new Date());
    clearTimeout(limite);
    marcar();
  }

  marcar();
  return () => { parado = true; clearTimeout(relogio); };
}
