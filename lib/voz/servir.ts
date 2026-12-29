import { chaveVoz } from "./chave";
import { emendar, partesDaFala, type Parte } from "./duat";
import { pcmParaMp3 } from "./mp3";
import type { Motor } from "./motor";
import { dividirParaTts, textoParaFala } from "./texto";
import { vozPara, type VozId } from "./vozes";

export type RespostaVoz =
  | { tipo: "audio"; mp3: Uint8Array }
  | { tipo: "vazio" }
  | { tipo: "erro"; status: 404 | 429 | 503; mensagem: string; usarVozSimples: boolean };

/** Resultado da reserva atômica no banco: "ok" ou qual limite barrou. */
export type Reserva = "ok" | "total" | "minuto" | "dia";

export type DepVoz = {
  /** O trecho, lido do livro (nunca do cliente); null se não existe ou não é de quem pede. */
  lerTrecho: (obra: string, ancora: string) => Promise<{ texto: string; idioma: string } | null>;
  /** Os motores de voz, na ordem em que são tentados. */
  motores: Motor[];
  reservar: (userId: string) => Promise<Reserva>;
  /** Avisa a gravação da madrugada de que alguém está esperando a voz. */
  avisar?: () => Promise<void>;
  audios: { ler: (chave: string) => Promise<Uint8Array | null>; guardar: (chave: string, mp3: Uint8Array) => Promise<void> };
};

const vozSimples = (status: 429 | 503, mensagem: string): RespostaVoz => ({ tipo: "erro", status, mensagem, usarVozSimples: true });
const RECUSA: Record<Exclude<Reserva, "ok">, string> = {
  total: "Muitos pedidos de uma vez. Em um minuto a voz volta.",
  minuto: "Muitos trechos novos de uma vez. Respire: em um minuto a voz volta.",
  dia: "Você ouviu muito hoje. Amanhã a voz volta; até lá, a voz simples.",
};
/** Cada pedaço cabe com folga no tempo de espera do motor. */
const PEDACO = 900;

/** Dois pedidos do mesmo trecho ao mesmo tempo esperam a mesma fala. */
const falando = new Map<string, Promise<Uint8Array | null>>();

type Falante = Pick<DepVoz, "motores" | "avisar"> & { audios: Pick<DepVoz["audios"], "guardar"> };

async function falar(chave: string, fala: string, partesDuat: Parte[], voz: VozId, idioma: string, dep: Falante): Promise<Uint8Array | null> {
  for (const m of dep.motores) {
    if (!m.fala(voz, idioma)) continue;
    try {
      // Um pedaço por vez: o motor divide o processador com os outros sites do servidor.
      const partes = [];
      // A voz de reserva não tem cauda de eco: com ela, a emenda é a comum.
      const duat = m.fiel && partesDuat.length > 0;
      for (const t of duat ? partesDuat.map((p) => p.texto) : dividirParaTts(fala, PEDACO)) {
        await dep.avisar?.().catch(() => {});
        partes.push(await m.falar(t, voz, idioma));
      }
      const { taxa, canais } = partes[0]!;
      const som = duat ? emendar(partes.map((p, i) => ({ pcm: p.pcm, pausa: partesDuat[i]!.pausa })), taxa, canais) : partes.map((p) => p.pcm);
      const mp3 = await pcmParaMp3(som, taxa, (taxa > 24_000 ? 64 : 48) * canais, canais);
      // Só fica guardado o que saiu na voz pedida: a de reserva não pode tomar o lugar dela para sempre.
      if (m.fiel) await dep.audios.guardar(chave, mp3).catch((e: unknown) => console.error("[voz] guardar:", e instanceof Error ? e.message : e));
      return mp3;
    } catch (e) {
      console.error("[voz]", m.nome, e instanceof Error ? e.message : e);
    }
  }
  return null;
}

/** O que a voz diz de um trecho, com que voz e em que arquivo; null se não há nada a falar. */
function prepararFala(obra: string, ancora: string, texto: string, idioma: string, pedida: VozId) {
  const fala = textoParaFala(texto);
  if (!/[\p{L}\p{N}]/u.test(fala)) return null;
  const voz = vozPara(pedida, idioma);
  const chave = chaveVoz(obra, ancora, fala, voz);
  return { chave, falar: (dep: Falante) => falar(chave, fala, voz === "duat" ? partesDaFala(texto) : [], voz, idioma, dep) };
}

/** Deixa um trecho gravado antes de alguém pedir (lib/voz/madrugada.ts). */
export async function gravarTrecho(
  p: { obra: string; ancora: string; texto: string; idioma: string; voz: VozId },
  dep: { motores: Motor[]; audios: { tem: (chave: string) => Promise<boolean>; guardar: DepVoz["audios"]["guardar"] }; podeGravar: () => Promise<boolean> },
): Promise<"gravado" | "já tem" | "sem fala" | "falhou" | "agora não"> {
  const f = prepararFala(p.obra, p.ancora, p.texto, p.idioma, p.voz);
  if (!f) return "sem fala";
  if (await dep.audios.tem(f.chave)) return "já tem";
  if (!(await dep.podeGravar())) return "agora não";
  return (await f.falar(dep)) ? "gravado" : "falhou";
}

/** Narração de um trecho: do disco, se alguém já ouviu; senão o motor lê e o áudio fica guardado. */
export async function servirVoz(p: { obra: string; ancora: string; userId: string; voz: VozId }, dep: DepVoz): Promise<RespostaVoz> {
  const trecho = await dep.lerTrecho(p.obra, p.ancora);
  if (!trecho) return { tipo: "erro", status: 404, mensagem: "Esse trecho não existe.", usarVozSimples: false };
  const f = prepararFala(p.obra, p.ancora, trecho.texto, trecho.idioma, p.voz);
  if (!f) return { tipo: "vazio" };
  const { chave } = f;
  const pronto = await dep.audios.ler(chave);
  if (pronto) return { tipo: "audio", mp3: pronto };

  // Quem só espera por uma fala em andamento não gasta a cota.
  if (!falando.has(chave)) {
    const reserva = await dep.reservar(p.userId);
    if (reserva !== "ok") return vozSimples(429, RECUSA[reserva]);
  }
  let vez = falando.get(chave);
  if (!vez) {
    vez = f.falar(dep).finally(() => falando.delete(chave));
    falando.set(chave, vez);
  }
  const mp3 = await vez;
  return mp3 ? { tipo: "audio", mp3 } : vozSimples(503, "A voz da Escola não respondeu agora. Seguimos com a voz simples.");
}
