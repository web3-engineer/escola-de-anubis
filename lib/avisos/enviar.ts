import { endpointPermitido } from "./validar.ts";

export type InscricaoPush = { id: string; endpoint: string; p256dh: string; auth: string; falhas: number };

/** Envia um payload a uma inscrição; deve lançar um erro com `statusCode` quando o serviço de push recusa. */
export type EnviadorPush = (inscricao: InscricaoPush, payload: string) => Promise<void>;

/** Ids das inscrições: enviadas, para remover (404/410 ou 3ª falha seguida) e que falharam mas seguem valendo. */
export type ResultadoEnvio = { ok: string[]; removidas: string[]; falhou: string[] };

/** Falhas seguidas até a inscrição ser removida. */
const MAX_FALHAS = 3;

/**
 * Manda o aviso a todas as inscrições de uma pessoa. O payload só leva título, corpo e href (nada sensível).
 * Uma inscrição ruim nunca impede as outras: o erro vira o resultado dela.
 */
export async function enviarPush(inscricoes: InscricaoPush[], aviso: { titulo: string; corpo: string; href: string }, enviar: EnviadorPush): Promise<ResultadoEnvio> {
  const payload = JSON.stringify({ titulo: aviso.titulo, corpo: aviso.corpo, href: aviso.href });
  const r: ResultadoEnvio = { ok: [], removidas: [], falhou: [] };
  await Promise.all(
    inscricoes.map(async (i) => {
      try {
        await enviar(i, payload);
        r.ok.push(i.id);
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410 || i.falhas + 1 >= MAX_FALHAS) r.removidas.push(i.id);
        else r.falhou.push(i.id);
      }
    }),
  );
  return r;
}

/** Enviador real, com as chaves VAPID do ambiente. Só no servidor. */
export function enviadorWebPush(): EnviadorPush {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  const assunto = process.env.VAPID_SUBJECT;
  if (!publica || !privada || !assunto) throw new Error("Push não configurado: defina NEXT_PUBLIC_VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT.");
  return async (i, payload) => {
    // Defesa em profundidade: mesmo uma inscrição já gravada só é usada se o endpoint for de um serviço de push conhecido.
    // 410 faz o ciclo apagar a inscrição suspeita.
    if (!endpointPermitido(i.endpoint)) throw Object.assign(new Error("Endpoint de push fora da lista permitida."), { statusCode: 410 });
    const webpush = await import("web-push"); // web-push 4.x é ESM com exports nomeados (sem default)
    webpush.setVapidDetails(assunto, publica, privada);
    // TTL de 1 hora: um lembrete atrasado demais deixa de fazer sentido e o serviço de push o descarta.
    await webpush.sendNotification({ endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, payload, { TTL: 3600, urgency: "low" });
  };
}
