import { chaveVoz } from "./chave";
import { escolherDespejo, mesAtual, type LimitesVoz } from "./cota";
import { pcmParaMp3 } from "./mp3";
import { dividirParaTts, textoParaFala } from "./texto";

export type RespostaVoz =
  | { tipo: "audio"; chave: string; mp3: Uint8Array }
  | { tipo: "vazio" }
  | { tipo: "erro"; status: 404 | 429 | 503; mensagem: string; usarVozSimples: boolean };

/** Resultado da reserva atômica no banco: "ok" ou qual limite barrou (total por minuto, sínteses por minuto, por dia). */
export type Reserva = "ok" | "total" | "minuto" | "dia";

export type DepVoz = {
  limites: LimitesVoz;
  agora: () => Date;
  /** Tradução da seção, lida do conteúdo (nunca do cliente); null se a obra/âncora não existe. */
  lerTraducao: (obra: string, ancora: string) => string | null;
  tts: (texto: string) => Promise<{ pcm: Int16Array; taxa: number }>;
  db: {
    acharCache: (chave: string) => Promise<{ bytes: number } | null>;
    tocarCache: (chave: string) => Promise<void>;
    gravarCache: (r: { chave: string; obra: string; ancora: string; bytes: number }) => Promise<void>;
    /** Total guardado e os mais antigos (até ~1000), para a limpeza. */
    listarCache: () => Promise<{ total: number; antigos: { chave: string; bytes: number; ultimo_uso: string }[] }>;
    apagarCache: (chaves: string[]) => Promise<void>;
    /** Conta e registra o pedido de uma vez só (sem corrida entre pedidos paralelos do mesmo membro). */
    reservar: (userId: string, novo: boolean) => Promise<Reserva>;
    trafegoDoMes: (mes: string) => Promise<number>;
    somarTrafego: (mes: string, bytes: number) => Promise<number>;
  };
  storage: {
    enviar: (chave: string, mp3: Uint8Array) => Promise<void>;
    apagar: (chaves: string[]) => Promise<void>;
    /** Bytes do MP3, ou null se o arquivo não existe mais. */
    baixar: (chave: string) => Promise<Uint8Array | null>;
  };
};

const vozSimples = (status: 429 | 503, mensagem: string): RespostaVoz => ({ tipo: "erro", status, mensagem, usarVozSimples: true });

const RECUSA: Record<Exclude<Reserva, "ok">, string> = {
  total: "Muitos pedidos de uma vez. Em um minuto a voz volta.",
  minuto: "Muitos trechos novos de uma vez. Respire: em um minuto a voz volta.",
  dia: "Você ouviu muito hoje. Amanhã a voz volta; até lá, a voz simples.",
};

/** Mapeia com no máximo `n` promessas ao mesmo tempo, mantendo a ordem. */
async function mapaLimitado<T, R>(itens: T[], n: number, f: (x: T) => Promise<R>): Promise<R[]> {
  const saida = new Array<R>(itens.length);
  let proximo = 0;
  await Promise.all(
    Array.from({ length: Math.min(n, itens.length) }, async () => {
      while (proximo < itens.length) {
        const i = proximo++;
        saida[i] = await f(itens[i]!);
      }
    }),
  );
  return saida;
}

/** Narração de um parágrafo: do cache se já existe; senão sintetiza (Leda), guarda e limpa o que passar do teto. */
export async function servirVoz(p: { obra: string; ancora: string; userId: string }, dep: DepVoz): Promise<RespostaVoz> {
  const traducao = dep.lerTraducao(p.obra, p.ancora);
  if (traducao === null) return { tipo: "erro", status: 404, mensagem: "Esse trecho não existe.", usarVozSimples: false };
  const fala = textoParaFala(traducao);
  if (!fala) return { tipo: "vazio" };

  const mes = mesAtual(dep.agora());
  if ((await dep.db.trafegoDoMes(mes)) >= dep.limites.trafegoBytes) return vozSimples(503, "A voz da Escola descansa até o mês virar. Seguimos com a voz simples.");

  const chave = chaveVoz(p.obra, p.ancora, fala);
  const guardado = await dep.db.acharCache(chave);
  let reserva = await dep.db.reservar(p.userId, !guardado);
  if (reserva !== "ok") return vozSimples(429, RECUSA[reserva]);

  if (guardado) {
    const mp3 = await dep.storage.baixar(chave);
    if (mp3) {
      await dep.db.tocarCache(chave);
      await dep.db.somarTrafego(mes, mp3.length);
      return { tipo: "audio", chave, mp3 };
    }
    // A linha ficou órfã (arquivo apagado): tira a linha e gera de novo, agora como síntese nova.
    await dep.db.apagarCache([chave]);
    reserva = await dep.db.reservar(p.userId, true);
    if (reserva !== "ok") return vozSimples(429, RECUSA[reserva]);
  }

  let mp3: Uint8Array;
  try {
    const partes = await mapaLimitado(dividirParaTts(fala), 4, (pedaco) => dep.tts(pedaco));
    mp3 = pcmParaMp3(partes.map((x) => x.pcm), partes[0]!.taxa);
  } catch {
    return vozSimples(503, "A voz da Escola não respondeu agora. Seguimos com a voz simples.");
  }

  await dep.storage.enviar(chave, mp3);
  await dep.db.gravarCache({ chave, obra: p.obra, ancora: p.ancora, bytes: mp3.length });
  const { total, antigos } = await dep.db.listarCache();
  const apagar = escolherDespejo(antigos, dep.limites.tetoBytes, dep.limites.alvoBytes, total).filter((k) => k !== chave);
  if (apagar.length) {
    // Linhas primeiro: um arquivo órfão só ocupa espaço; uma linha órfã quebraria a escuta.
    await dep.db.apagarCache(apagar);
    await dep.storage.apagar(apagar);
  }
  await dep.db.somarTrafego(mes, mp3.length);
  return { tipo: "audio", chave, mp3 };
}
