import { chaveVoz } from "./chave";
import { escolherDespejo, mesAtual, type LimitesVoz } from "./cota";
import { pcmParaMp3 } from "./mp3";
import { dividirParaTts, textoParaFala } from "./texto";

export type RespostaVoz =
  | { tipo: "url"; url: string }
  | { tipo: "vazio" }
  | { tipo: "erro"; status: 404 | 429 | 503; mensagem: string; usarVozSimples: boolean };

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
    contarPedidos: (userId: string, desde: Date) => Promise<number>;
    registrarPedido: (userId: string) => Promise<void>;
    trafegoDoMes: (mes: string) => Promise<number>;
    somarTrafego: (mes: string, bytes: number) => Promise<number>;
  };
  storage: {
    enviar: (chave: string, mp3: Uint8Array) => Promise<void>;
    apagar: (chaves: string[]) => Promise<void>;
    urlAssinada: (chave: string) => Promise<string>;
  };
};

const vozSimples = (status: 429 | 503, mensagem: string): RespostaVoz => ({ tipo: "erro", status, mensagem, usarVozSimples: true });

/** Narração de um parágrafo: do cache se já existe; senão sintetiza (Leda), guarda e limpa o que passar do teto. */
export async function servirVoz(p: { obra: string; ancora: string; userId: string }, dep: DepVoz): Promise<RespostaVoz> {
  const traducao = dep.lerTraducao(p.obra, p.ancora);
  if (traducao === null) return { tipo: "erro", status: 404, mensagem: "Esse trecho não existe.", usarVozSimples: false };
  const fala = textoParaFala(traducao);
  if (!fala) return { tipo: "vazio" };

  const agora = dep.agora();
  const mes = mesAtual(agora);
  if ((await dep.db.trafegoDoMes(mes)) >= dep.limites.trafegoBytes) return vozSimples(503, "A voz da Escola descansa até o mês virar. Seguimos com a voz simples.");

  const chave = chaveVoz(p.obra, p.ancora, fala);
  const guardado = await dep.db.acharCache(chave);
  if (guardado) {
    await dep.db.tocarCache(chave);
    await dep.db.somarTrafego(mes, guardado.bytes);
    return { tipo: "url", url: await dep.storage.urlAssinada(chave) };
  }

  const minuto = await dep.db.contarPedidos(p.userId, new Date(agora.getTime() - 60_000));
  if (minuto >= dep.limites.porMinuto) return vozSimples(429, "Muitos trechos novos de uma vez. Respire: em um minuto a voz volta.");
  const dia = await dep.db.contarPedidos(p.userId, new Date(agora.getTime() - 86_400_000));
  if (dia >= dep.limites.porDia) return vozSimples(429, "Você ouviu muito hoje. Amanhã a voz volta; até lá, a voz simples.");
  await dep.db.registrarPedido(p.userId);

  let mp3: Uint8Array;
  try {
    const partes = [];
    for (const pedaco of dividirParaTts(fala)) partes.push(await dep.tts(pedaco));
    mp3 = pcmParaMp3(partes.map((x) => x.pcm), partes[0]!.taxa);
  } catch {
    return vozSimples(503, "A voz da Escola não respondeu agora. Seguimos com a voz simples.");
  }

  await dep.storage.enviar(chave, mp3);
  await dep.db.gravarCache({ chave, obra: p.obra, ancora: p.ancora, bytes: mp3.length });
  const { total, antigos } = await dep.db.listarCache();
  const apagar = escolherDespejo(antigos, dep.limites.tetoBytes, dep.limites.alvoBytes, total).filter((k) => k !== chave);
  if (apagar.length) {
    await dep.storage.apagar(apagar);
    await dep.db.apagarCache(apagar);
  }
  await dep.db.somarTrafego(mes, mp3.length);
  return { tipo: "url", url: await dep.storage.urlAssinada(chave) };
}
