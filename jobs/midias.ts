import { cuidarDasLives, faxinaGravacoes, prepararPastaGravacoes } from "../lib/live/cuidar.ts";
import { faxinaStories } from "../lib/stories/faxina.ts";
import { faxina, prepararFila } from "../lib/midia/preparar.ts";
import { vozDaMadrugada } from "./voz-madrugada.ts";

/** Processo que converte vídeos e áudios (serviço `midias` do docker-compose), longe do site para nunca o deixar lento. */
let parando = false;
for (const sinal of ["SIGTERM", "SIGINT"] as const) process.once(sinal, () => { parando = true; });
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
/** Uma espera longa que não segura o processo na hora de sair. */
const esperarSemPrender = (ms: number) => new Promise((ok) => setTimeout(ok, ms).unref());
const avisar = (oque: string) => (e: unknown) => console.error(`${oque}:`, e instanceof Error ? e.message : "falha");

void (async () => {
  await prepararPastaGravacoes();
  // Em paralelo: uma conversão demorada não pode atrasar o cuidado com as lives.
  void (async () => { while (!parando) { await cuidarDasLives().catch(avisar("Cuidado das lives")); await esperar(15_000); } })();
  // De madrugada, deixa os livros da Escola gravados. Também em paralelo: cada noite leva horas.
  void (async () => { while (!parando) { await vozDaMadrugada(() => parando).catch(avisar("Voz da madrugada")); await esperarSemPrender(10 * 60_000); } })();
  console.info("Preparo de mídias ligado.");
  for (let proxima = 0; !parando; await esperar(1000)) {
    await prepararFila().catch(async (e) => { avisar("Fila de mídia")(e); await esperar(10_000); });
    if (Date.now() >= proxima) {
      proxima = Date.now() + 3600_000;
      const n = (await faxinaStories().catch((e) => { avisar("Faxina de stories")(e); return 0; })) + (await faxina().catch((e) => { avisar("Faxina de mídias")(e); return 0; })) + (await faxinaGravacoes().catch((e) => { avisar("Faxina de gravações")(e); return 0; }));
      if (n) console.info("Faxina de mídias", { apagadas: n });
    }
  }
})();
