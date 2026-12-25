import { spawn } from "node:child_process";
import { rename, stat } from "node:fs/promises";
import { arquivoFaixa, faxinaRessonancia, gravarAgora, gravarColunas, gravarMedida, gravarQuadro, lerAgora, lerColunas, lerMedida, prepararPastas, ultimoOuvinte } from "../lib/ressonancia/disco.ts";
import { lerRaios, medirHora } from "../lib/ressonancia/fontes.ts";
import { compor, type Partitura } from "../lib/ressonancia/musica.ts";
import { montarQuadro, type HoraDoQuadro } from "../lib/ressonancia/quadro.ts";
import { TAXA_SOM, tocar } from "../lib/ressonancia/sintese.ts";
import { GANHOS } from "../lib/ressonancia/volume.ts";
import { DURA_FAIXA, FAIXAS_NA_LISTA, type Faixa, type Medida, type Raios } from "../lib/ressonancia/tipos.ts";

/**
 * O serviço que escuta a Terra (`ressonancia` no docker-compose): lê os raios e o sensor, e compõe uma faixa a cada cinco
 * minutos. Sem inteligência artificial e sem custo por faixa: é só conta, uns quinze segundos de um núcleo por música.
 * A síntese roda num processo filho (`compor`), para nunca atrasar a leitura dos raios.
 */
const HORA = 3600_000;
const esperar = (ms: number) => new Promise((ok) => setTimeout(ok, ms));
const avisar = (oque: string) => (e: unknown) => console.error(`${oque}:`, e instanceof Error ? e.message : "falha");

/** No processo filho: recebe a partitura e deixa o arquivo pronto. */
async function comporArquivo() {
  let texto = "";
  for await (const parte of process.stdin) texto += parte;
  const p = JSON.parse(texto) as Partitura;
  const saidas = GANHOS.map((_, d) => arquivoFaixa(p.id, d));
  const aac = ["-c:a", "aac", "-b:a", "112k", "-movflags", "+faststart", "-f", "mp4"];
  const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "f32le", "-ar", String(TAXA_SOM), "-ac", "2", "-i", "-", "-filter_complex", `highpass=f=32,lowpass=f=12000,asplit=${GANHOS.length}${GANHOS.map((_, d) => `[s${d}]`).join("")};${GANHOS.map((g, d) => `[s${d}]volume=${g}[v${d}]`).join(";")}`, ...saidas.flatMap((s, d) => ["-map", `[v${d}]`, ...aac, `${s}.parte`])], { stdio: ["pipe", "inherit", "inherit"] });
  const saiu = new Promise<number | null>((ok, nao) => ff.on("error", nao).on("close", ok));
  ff.stdin.on("error", () => {});
  ff.stdin.end(Buffer.from(tocar(p).buffer));
  if ((await saiu) !== 0) throw new Error("o ffmpeg não terminou");
  for (const s of saidas) await rename(`${s}.parte`, s);
}

function mandarCompor(p: Partitura): Promise<void> {
  return new Promise((ok, nao) => {
    const filho = spawn(process.execPath, [process.argv[1]!, "compor"], { stdio: ["pipe", "inherit", "inherit"], timeout: 180_000 });
    filho.on("error", nao).on("close", (c) => (c === 0 ? ok() : nao(new Error("a faixa não saiu"))));
    filho.stdin.on("error", () => {});
    filho.stdin.end(JSON.stringify(p));
  });
}

async function escutar() {
  let parando = false;
  for (const sinal of ["SIGTERM", "SIGINT"] as const) process.once(sinal, () => { parando = true; setTimeout(() => process.exit(0), 500); });
  await prepararPastas();
  const antes = await lerAgora();
  let raios: Raios | null = antes?.raios ?? null;
  let faixas: Faixa[] = [];
  for (const f of antes?.faixas ?? []) if (await stat(arquivoFaixa(f.id)).catch(() => null)) faixas.push(f);
  let medidas: Medida[] = [];
  const publicar = () => gravarAgora({ em: new Date().toISOString(), raios, medidas, faixas }).catch(avisar("Gravar a leitura"));
  console.info("Escutando a Terra.");

  /** As últimas 24 horas do sensor: o que já foi lido vem do disco; o que falta, uma hora de cada vez, sem pressa. */
  const horas = async () => {
    // A hora tem de ter acabado, com um quarto de hora de folga para a estação mandar tudo.
    const ultima = Math.floor((Date.now() - 75 * 60_000) / HORA) * HORA;
    const quadro: HoraDoQuadro[] = [];
    for (let k = 0; k < 24 && !parando; k++) {
      const hora = new Date(ultima - k * HORA);
      let m = await lerMedida(hora.toISOString());
      let colunas = await lerColunas(hora.toISOString());
      if (!m || !colunas) {
        // Só a hora mais nova pergunta se a estação voltou a transmitir.
        const lida = await medirHora(hora, { tentarAgora: k === 0 });
        if (lida) {
          const { colunas: novas, ...medida } = lida;
          await gravarColunas(medida.hora, novas);
          await gravarMedida(medida);
          [m, colunas] = [medida, novas];
        }
        await esperar(1500);
      }
      if (!m) continue;
      if (colunas) quadro.push({ hora: m.hora, medidaEm: m.medidaEm, colunas });
      medidas = [...medidas.filter((x) => x.hora !== m.hora && +new Date(x.hora) > ultima - 24 * HORA), m].sort((a, b) => a.hora.localeCompare(b.hora));
      if (k < 2 || k === 23) await publicar();
    }
    const desenho = montarQuadro(quadro, new Date(ultima));
    if (desenho) await gravarQuadro(desenho);
  };
  const ouvirCeu = async () => {
    const r = await lerRaios();
    if (r) raios = r;
  };
  /** Uma faixa por fatia de cinco minutos, com o céu daquele instante. Sem leitura nenhuma, não nasce faixa: a lista repete. */
  const cantar = async () => {
    const id = Math.floor(Date.now() / 1000 / DURA_FAIXA);
    if (faixas[0]?.id === id) return;
    await ouvirCeu().catch(avisar("Raios"));
    const frescos = raios && Date.now() - +new Date(raios.ate) < 20 * 60_000 ? raios : null;
    const modos = medidas.at(-1)?.modos;
    if (!frescos && !modos) return;
    const p = compor(id, { modos, raios: frescos });
    await mandarCompor(p);
    const faixa: Faixa = { id: p.id, titulo: p.titulo, origem: p.origem, dura: p.dura, bpm: p.bpm, f1: p.f1, raiz: p.raiz, porMinuto: p.porMinuto, criada: new Date().toISOString() };
    faixas = [faixa, ...faixas].slice(0, FAIXAS_NA_LISTA);
    await publicar();
    await faxinaRessonancia(faixas.map((f) => f.id));
  };

  const sempre = async (nome: string, fazer: () => Promise<void>, pausa: () => Promise<number> | number) => {
    while (!parando) {
      const certo = await fazer().then(() => true, (e) => { avisar(nome)(e); return false; });
      await esperar(certo ? await pausa() : 30_000);
    }
  };
  // A primeira hora do sensor antes de tudo: a primeira faixa já nasce com a batida medida.
  const primeira = horas().catch(avisar("Sensor"));
  await Promise.race([primeira, (async () => { while (!medidas.length) await esperar(200); })(), esperar(60_000)]);
  void primeira.then(() => sempre("Sensor", horas, () => 10 * 60_000));
  void sempre("Raios", async () => { await ouvirCeu(); await publicar(); }, async () => (Date.now() - (await ultimoOuvinte()) < 120_000 ? 20_000 : 5 * 60_000));
  await sempre("Música", cantar, () => 5000);
}

void (process.argv[2] === "compor" ? comporArquivo() : escutar()).catch((e) => {
  avisar("Ressonância")(e);
  process.exit(1);
});
