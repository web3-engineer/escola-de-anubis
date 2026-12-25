import type { LeituraDoDia } from "@/lib/ritual/leitura";

/** Onde ficam os arquivos do jogo em /public. Versão nova do jogo = pasta nova: o navegador guarda cada uma por um ano. */
export const PASTA_DO_JOGO = "/jogos/tarot/v2";
/**
 * Imagens e sons do jogo. Os sons são os nossos, postos no pacote por scripts/compor-sons-do-taro.py: ao trocar de novo,
 * o arquivo ganha outro número. Uma versão nova do jogo vem com os sons antigos: passe o script nela antes de publicar.
 */
export const DADOS_DO_JOGO = `${PASTA_DO_JOGO}/jogo-2.data.br`;

/**
 * A conversa entre a Escola e o jogo. O jogo é só o que se vê: quem sorteia é o banco (tirarCartaDoDia).
 *   jogo → página (eventos em window): "tarot:comecou" quando o baralho se mexe, "tarot:escolheu" quando a pessoa pega uma carta do
 *     leque (é aqui que a página sorteia) e "tarot:revelada" quando a carta acabou de virar.
 *   página → jogo (SendMessage): ReceberCarta entrega a carta sorteada, Recomecar volta ao baralho quando o sorteio falhou.
 * Se a carta demorar, o jogo a espera sem virar.
 */
export const OBJETO = "Pagina";
export const COMECOU = "tarot:comecou";
export const ESCOLHEU = "tarot:escolheu";
export const REVELADA = "tarot:revelada";

/** O que o jogo precisa saber da carta. A leitura completa fica na página. */
export function cartaParaOJogo({ carta, invertida }: LeituraDoDia): string {
  return JSON.stringify({ n: carta.n, invertida, titulo: carta.titulo, resumo: carta.resumo });
}
