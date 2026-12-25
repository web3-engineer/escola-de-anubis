import { doLeste, doOeste, lerGlm } from "./raios";
import { lerHora, type Coluna } from "./sinal";
import type { Medida, Raio, Raios } from "./tipos";

const HORA = 3600_000;
const DIA = 24 * HORA;
const AGENTE = { "User-Agent": "leitor-ressonancia/1.0" };

async function baixar(url: string, espera = 40_000): Promise<Buffer | null> {
  const r = await fetch(url, { headers: AGENTE, signal: AbortSignal.timeout(espera) });
  if (r.status === 404 || r.status === 204) return null;
  if (!r.ok) throw new Error(`${new URL(url).host} respondeu ${r.status}`);
  return Buffer.from(await r.arrayBuffer());
}

/**
 * O sensor: bobinas magnéticas do observatório de Piñon Flat, na Califórnia (rede PY, UC San Diego), pela API aberta FDSN
 * da EarthScope. A hora inteira, a 200 medidas por segundo: uns sete megabytes.
 */
const TAXA = 200;
const daEstacao = (inicio: Date) => {
  const iso = (d: Date) => d.toISOString().slice(0, 19);
  const q = new URLSearchParams({ net: "PY", sta: "BPH11", cha: "HFN,HFE", start: iso(inicio), end: iso(new Date(+inicio + HORA - 1000)), nodata: "404" });
  return baixar(`https://service.earthscope.org/fdsnws/dataselect/1/query?${q}`, 90_000);
};

/** A mesma hora do mesmo dia em outros anos e nos dias vizinhos: a batida segue o Sol e a estação do ano. */
export function parecidas(hora: Date): Date[] {
  const saida: Date[] = [];
  for (const anos of [1, 2, 3])
    for (const dias of [0, 1, -1, 2, -2, 5, -5]) {
      const d = new Date(+hora + dias * DIA);
      d.setUTCFullYear(d.getUTCFullYear() - anos);
      saida.push(d);
    }
  return saida;
}

export type HoraLida = Medida & { colunas: Coluna[] };
/** Lê uma hora: a de agora, se a estação estiver transmitindo; senão, a parecida mais próxima que ela guardou. */
export async function medirHora(hora: Date, { tentarAgora = true, buscar = daEstacao } = {}): Promise<HoraLida | null> {
  let erro: unknown;
  for (const quando of [...(tentarAgora ? [hora] : []), ...parecidas(hora)]) {
    try {
      const buf = await buscar(quando);
      if (buf) return { hora: hora.toISOString(), medidaEm: quando.toISOString(), ...lerHora(buf, TAXA, quando) };
    } catch (e) {
      // Rede fora: não adianta percorrer os anos. Arquivo ruim: o vizinho pode estar bom.
      if (!buscarSegue(e)) throw e;
      erro = e;
    }
  }
  if (erro) throw erro;
  return null;
}
const buscarSegue = (e: unknown) => e instanceof Error && /miniSEED|sinal/.test(e.message);

/** Os satélites GOES da NOAA (domínio público) publicam os raios de 20 em 20 segundos. */
const BALDES = [["noaa-goes19", doLeste], ["noaa-goes18", doOeste]] as const;
const pasta = (d: Date) => `GLM-L2-LCFA/${d.getUTCFullYear()}/${String(Math.floor((+d - Date.UTC(d.getUTCFullYear(), 0, 0)) / DIA)).padStart(3, "0")}/${String(d.getUTCHours()).padStart(2, "0")}/`;

/** O fim da janela, escrito no nome do arquivo: _e20263582248200 (ano, dia do ano, hora, minuto, segundo e décimo). */
export function fimDaJanela(nome: string): Date | null {
  const m = /_e(\d{4})(\d{3})(\d{2})(\d{2})(\d{2})(\d)_/.exec(nome);
  return m && new Date(Date.UTC(+m[1]!, 0, +m[2]!, +m[3]!, +m[4]!, +m[5]!, +m[6]! * 100));
}

async function ultimoArquivo(balde: string, agora: Date): Promise<{ nome: string; ate: Date } | null> {
  for (const d of [agora, new Date(+agora - HORA)]) {
    const lista = (await baixar(`https://${balde}.s3.amazonaws.com/?list-type=2&prefix=${pasta(d)}`, 15_000))?.toString() ?? "";
    const nome = [...lista.matchAll(/<Key>([^<]+)<\/Key>/g)].at(-1)?.[1];
    const ate = nome && fimDaJanela(nome);
    if (nome && ate) return { nome, ate };
  }
  return null;
}

/** Os raios dos últimos 20 segundos. Se um satélite falhar, o outro basta; nada com mais de dez minutos vale como "agora". */
export async function lerRaios(agora = new Date()): Promise<Raios | null> {
  const lidos = await Promise.allSettled(
    BALDES.map(async ([balde, meu]) => {
      const a = await ultimoArquivo(balde, agora);
      if (!a || +agora - +a.ate > 600_000) return null;
      const buf = await baixar(`https://${balde}.s3.amazonaws.com/${a.nome}`, 20_000);
      return buf && { ate: a.ate, pontos: lerGlm(buf).filter(meu) };
    }),
  );
  const bons = lidos.flatMap((r) => (r.status === "fulfilled" && r.value ? [r.value] : []));
  if (!bons.length) {
    const falha = lidos.find((r) => r.status === "rejected");
    if (falha) throw (falha as PromiseRejectedResult).reason;
    return null;
  }
  const pontos: Raio[] = bons.flatMap((b) => b.pontos);
  return { ate: new Date(Math.max(...bons.map((b) => +b.ate))).toISOString(), seg: 20, porMinuto: pontos.length * 3, pontos };
}
