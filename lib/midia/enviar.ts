import { PEDACO, REGRAS, type EstadoMidia, type MidiaPronta, type TipoMidia } from "./regras";

/** Uma falha com frase pronta para a pessoa. */
export class FalhaEnvio extends Error {}
const SEM_REDE = "A conexão caiu. Tente de novo.";
const esperar = (ms: number, sinal: AbortSignal) => new Promise<void>((ok, falha) => {
  const t = setTimeout(ok, ms);
  sinal.addEventListener("abort", () => { clearTimeout(t); falha(sinal.reason as Error); }, { once: true });
});

/** XHR porque só ele conta quanto já subiu dentro de um pedaço. */
function mandar(id: string, pos: number, pedaco: Blob, sinal: AbortSignal, aoAndar: (bytes: number) => void): Promise<{ status: number; recebido?: number; erro?: string }> {
  return new Promise((ok, falha) => {
    const x = new XMLHttpRequest();
    const parar = () => x.abort();
    x.open("PUT", `/api/midia/${id}?pos=${pos}`);
    x.upload.onprogress = (e) => aoAndar(e.loaded);
    x.onload = () => { try { ok({ status: x.status, ...(JSON.parse(x.responseText || "{}") as object) }); } catch { ok({ status: x.status }); } };
    x.onerror = () => falha(new TypeError("rede"));
    x.onabort = () => falha(sinal.reason ?? new DOMException("parado", "AbortError"));
    x.onloadend = () => sinal.removeEventListener("abort", parar);
    sinal.addEventListener("abort", parar, { once: true });
    x.send(pedaco);
  });
}

/** Quanto dura, se o aparelho souber abrir. Evita subir por minutos um vídeo que passa do limite. */
export function duracaoLocal(url: string, tipo: TipoMidia): Promise<number | null> {
  return new Promise((ok) => {
    const e = document.createElement(tipo);
    const fim = (v: number | null) => { clearTimeout(t); e.removeAttribute("src"); ok(v); };
    const t = setTimeout(() => fim(null), 4000);
    e.preload = "metadata";
    e.onloadedmetadata = () => fim(Number.isFinite(e.duration) ? e.duration : null);
    e.onerror = () => fim(null);
    e.src = url;
  });
}

type Aviso = { aoAbrir: (id: string) => void; aoSubir: (parte: number) => void; aoPreparar: () => void };

/** Sobe em pedaços, continuando de onde parou se a rede falhar, e espera o servidor preparar. */
export async function enviarMidia(arquivo: Blob, tipo: TipoMidia, sinal: AbortSignal, avisar: Aviso): Promise<MidiaPronta> {
  if (arquivo.size > REGRAS[tipo].bytes) throw new FalhaEnvio(`O arquivo passa de ${REGRAS[tipo].peso}.`);
  if (!arquivo.size) throw new FalhaEnvio("Este arquivo está vazio.");
  const inicio = await fetch("/api/midia", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tipo, tamanho: arquivo.size }), signal: sinal }).catch((e: unknown) => { throw sinal.aborted ? e : new FalhaEnvio(SEM_REDE); });
  const aberto = (await inicio.json().catch(() => ({}))) as { id?: string; erro?: string };
  if (!aberto.id) throw new FalhaEnvio(aberto.erro ?? "Não consegui começar o envio. Tente de novo.");
  const id = aberto.id;
  avisar.aoAbrir(id);
  for (let pos = 0, falhas = 0; pos < arquivo.size; ) {
    const r = await mandar(id, pos, arquivo.slice(pos, pos + PEDACO), sinal, (n) => avisar.aoSubir(Math.min(1, (pos + n) / arquivo.size))).catch((e: unknown) => { if (sinal.aborted) throw e; return null; });
    if (r && (r.status === 200 || r.status === 409) && r.recebido !== undefined && (r.status === 200 || r.recebido !== pos)) {
      pos = r.recebido;
      falhas = 0;
      continue;
    }
    if (r && r.status >= 400 && r.status < 500 && r.status !== 409) throw new FalhaEnvio(r.erro ?? "O envio parou. Tente de novo.");
    if (++falhas > 6) throw new FalhaEnvio(SEM_REDE);
    await esperar(Math.min(15_000, 800 * 2 ** falhas), sinal);
  }
  avisar.aoPreparar();
  for (let falhas = 0; ; ) {
    await esperar(1200, sinal);
    const r = await fetch(`/api/midia/${id}`, { signal: sinal }).catch((e: unknown) => { if (sinal.aborted) throw e; return null; });
    if (!r?.ok) {
      if (r?.status === 404 || ++falhas > 20) throw new FalhaEnvio(SEM_REDE);
      continue;
    }
    falhas = 0;
    const e = (await r.json()) as EstadoMidia;
    if (e.estado === "pronta") return e.midia;
    if (e.estado === "falhou") throw new FalhaEnvio(e.erro ?? "Não consegui preparar este arquivo. Tente outro.");
  }
}
export const desistirDaMidia = (id: string) => void fetch(`/api/midia/${id}`, { method: "DELETE", keepalive: true }).catch(() => {});
