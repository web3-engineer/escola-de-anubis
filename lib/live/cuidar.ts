import "server-only";
import { chmod, mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { EgressStatus } from "livekit-server-sdk";
import { bruto, criarPasta, ehId, enfileirar, gravacao, pastaGravacoes } from "@/lib/midia/disco";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { encerrarLive, liveLigada, livekit, quemEsta } from "./servidor";
import { HORAS_MAX } from "./tipos";

/** Quanto se espera por quem transmite, se a conexão dele cair. */
const ESPERA_MS = 75_000;
const PREPARO_MS = 20 * 60_000;
const sumiuEm = new Map<string, number>();

type Aberta = { id: string; dono: string; estado: string; criada_em: string; comecou_em: string | null };

/** O que fazer com uma live aberta. `presente`: quem transmite está na sala; null = a sala nem existe. */
export function destino(l: Pick<Aberta, "estado" | "criada_em" | "comecou_em">, presente: boolean | null, sumiu: number | undefined, agora: number): "segue" | "esperar" | "encerrar" {
  if (l.estado === "preparando") return agora - new Date(l.criada_em).getTime() > PREPARO_MS ? "encerrar" : "segue";
  if (l.comecou_em && agora - new Date(l.comecou_em).getTime() > HORAS_MAX * 3600_000) return "encerrar";
  if (presente === null) return "encerrar";
  if (presente) return "segue";
  return sumiu !== undefined && agora - sumiu > ESPERA_MS ? "encerrar" : "esperar";
}

/** Roda a cada 15 segundos (jobs/midias.ts): fecha lives abandonadas e recolhe as gravações prontas. */
export async function cuidarDasLives(agora = Date.now()) {
  if (!liveLigada()) return;
  const sb = criarClienteAdmin();
  const { salas } = livekit();
  const { data, error } = await sb.from("lives").select("id, dono, estado, criada_em, comecou_em").neq("estado", "encerrada");
  if (error) throw error;
  const existem = new Set((await salas.listRooms()).map((r) => r.name));
  const abertas = (data ?? []) as Aberta[];
  for (const l of abertas) {
    const presente = existem.has(l.id) ? (await quemEsta(l.id, l.dono)).includes(l.dono) : null;
    const d = destino(l, presente, sumiuEm.get(l.id), agora);
    if (d === "esperar") sumiuEm.set(l.id, sumiuEm.get(l.id) ?? agora);
    else sumiuEm.delete(l.id);
    if (d === "encerrar") await encerrarLive(l.id);
  }
  // Conta apagada no meio da transmissão: a sala não tem mais dona no banco. Confere de novo, porque uma live pode ter aberto entre as duas leituras.
  const donas = new Set(abertas.map((l) => l.id));
  const orfas = [...existem].filter((r) => !donas.has(r));
  if (orfas.length) {
    const { data: novas } = await sb.from("lives").select("id").in("id", orfas).neq("estado", "encerrada");
    const vivas = new Set((novas ?? []).map((x: { id: string }) => x.id));
    for (const r of orfas) if (!vivas.has(r)) await salas.deleteRoom(r).catch(() => {});
  }
  await recolherGravacoes();
}

type Gravada = { id: string; dono: string; egress_id: string; gravar: boolean; terminou_em: string | null };
const FIM: EgressStatus[] = [EgressStatus.EGRESS_COMPLETE, EgressStatus.EGRESS_FAILED, EgressStatus.EGRESS_ABORTED, EgressStatus.EGRESS_LIMIT_REACHED];

async function recolherGravacoes() {
  const sb = criarClienteAdmin();
  const { data, error } = await sb.from("lives").select("id, dono, egress_id, gravar, terminou_em").eq("estado", "encerrada").not("egress_id", "is", null).limit(20);
  if (error) throw error;
  for (const l of (data ?? []) as Gravada[]) {
    const [e] = await livekit().gravador.listEgress({ egressId: l.egress_id });
    const velha = Date.now() - new Date(l.terminou_em ?? 0).getTime() > 30 * 60_000;
    if (e ? !FIM.includes(e.status) && !velha : !velha) continue;
    const arquivo = gravacao(l.id), tamanho = (await stat(arquivo).catch(() => null))?.size ?? 0;
    if (!l.gravar || !tamanho) {
      if (l.gravar) console.error("Gravação de live sem arquivo:", l.id, e?.error ?? "");
      await rm(arquivo, { force: true });
      await sb.from("lives").update({ egress_id: null, gravar: false }).eq("id", l.id);
      continue;
    }
    const { data: m, error: e1 } = await sb.from("midias").insert({ dono: l.dono, tipo: "video", origem: "live", estado: "preparando", tamanho }).select("id").single<{ id: string }>();
    if (e1) throw e1;
    await criarPasta(l.dono, m.id);
    await rename(arquivo, bruto(l.dono, m.id));
    await sb.from("lives").update({ midia_id: m.id, egress_id: null }).eq("id", l.id);
    await enfileirar(m.id);
  }
}

/** O gravador roda em outro contêiner, com outro usuário: a pasta é a única que os dois escrevem. */
export async function prepararPastaGravacoes() {
  await mkdir(pastaGravacoes(), { recursive: true });
  await chmod(pastaGravacoes(), 0o777).catch(() => {});
}

/** Gravação que o banco já não espera (conta apagada no meio, arquivo que chegou tarde). A folga passa do tempo máximo de uma live. */
export async function faxinaGravacoes(agora = Date.now()): Promise<number> {
  const velhos: string[] = [];
  for (const n of await readdir(pastaGravacoes()).catch(() => [] as string[])) {
    const em = (await stat(path.join(pastaGravacoes(), n)).catch(() => null))?.mtimeMs ?? agora;
    if (agora - em > (HORAS_MAX + 1) * 3600_000) velhos.push(n);
  }
  const ids = velhos.map((n) => n.replace(/\.mp4$/, "")).filter(ehId);
  const { data, error } = await criarClienteAdmin().from("lives").select("id").in("id", ids).not("egress_id", "is", null);
  if (error) throw error;
  const esperadas = new Set((data ?? []).map((l: { id: string }) => `${l.id}.mp4`));
  const sobras = velhos.filter((n) => !esperadas.has(n));
  for (const n of sobras) await rm(path.join(pastaGravacoes(), n), { force: true });
  return sobras.length;
}
