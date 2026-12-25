import type { LeituraDoDia } from "@/lib/ritual/leitura";

/** Onde ficam os arquivos do jogo em /public. Versão nova do jogo = pasta nova: o navegador guarda cada uma por um ano. */
export const PASTA_DO_JOGO = "/jogos/tarot/v1";

/**
 * A conversa entre a Escola e o jogo. O jogo é só o que se vê: quem sorteia é o banco (tirarCartaDoDia).
 *   jogo → página (eventos em window): "tarot:comecou" no primeiro toque no baralho, "tarot:revelada" quando a carta acabou de virar.
 *   página → jogo (SendMessage): ReceberCarta entrega a carta sorteada, Recomecar volta ao baralho quando o sorteio falhou.
 * Se a carta demorar, o jogo a espera sem virar.
 */
export const OBJETO = "Pagina";
export const COMECOU = "tarot:comecou";
export const REVELADA = "tarot:revelada";

/** O que o jogo precisa saber da carta. A leitura completa fica na página. */
export function cartaParaOJogo({ carta, invertida }: LeituraDoDia): string {
  return JSON.stringify({ n: carta.n, invertida, titulo: carta.titulo, resumo: carta.resumo });
}
