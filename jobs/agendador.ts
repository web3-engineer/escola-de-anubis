import { iniciarAgendador, rodarTarefas, umaVezPorDia, type Tarefa } from "../lib/avisos/agendador.ts";
import { linksAfiliados } from "./afiliados-links.ts";
import { vendasAfiliados } from "./afiliados-vendas.ts";
import { avisosDeEstudo } from "./avisos-estudo.ts";
import { sugestoesLoja } from "./avisos-loja.ts";
import { lembretesRitual } from "./lembretes-ritual.ts";
import { rascunhoTestemunha } from "./testemunha.ts";

/** Processo do agendador (serviço `agendador` do docker-compose). Com `--uma-vez`, roda tudo agora e sai. */
const tarefas: Tarefa[] = [
  { nome: "lembretes-ritual", executar: lembretesRitual },
  { nome: "avisos-estudo", executar: avisosDeEstudo },
  { nome: "sugestoes-loja", executar: sugestoesLoja },
  { nome: "links-afiliados", executar: linksAfiliados },
  { nome: "vendas-afiliados", executar: umaVezPorDia(7, vendasAfiliados) }, // 4h de Brasília
  { nome: "testemunha", executar: umaVezPorDia(9, rascunhoTestemunha) }, // 6h de Brasília; por último: a pesquisa leva minutos
];

if (process.argv.includes("--uma-vez")) {
  void rodarTarefas(tarefas, new Date()).then((falhas) => { process.exitCode = falhas.length ? 1 : 0; });
} else {
  const parar = iniciarAgendador({
    tarefas,
    cadaMin: 15,
    limiteMs: 10 * 60_000,
    aoTravar: () => { console.error("Rodada travada há 10 minutos; reiniciando o agendador."); process.exit(1); },
  });
  // Deixa a rodada em andamento terminar: sem relógio marcado, o processo sai sozinho.
  for (const sinal of ["SIGTERM", "SIGINT"] as const) process.once(sinal, parar);
  console.info("Agendador ligado: a cada 15 minutos.");
}
