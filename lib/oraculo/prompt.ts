import { grauESigno, NOME_SIGNO, NOME_CORPO, nomesDosSignos } from "@/lib/astro/nomes";
import { aspectosNatais } from "@/lib/astro/aspectos";
import { signosPossiveis } from "@/lib/astro/certeza";
import { CORPOS } from "@/lib/astro/tipos";
import { referenciasAstrologicas } from "./referenciasAstrologicas";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import type { CeuDoDia } from "@/lib/ritual/ceu";
import { listarVerbetes } from "@/lib/biblioteca/carregar";
import { nomeTradicao } from "@/lib/biblioteca/tradicoes";
import { capitulo } from "@/lib/desperto/capitulos";
import { PERSONA_ANUBIS } from "./anubis";

/** A voz de Anúbis seguida das regras de trabalho, que valem em toda resposta. */
const PERSONA = `${PERSONA_ANUBIS}

## Resposta útil
Responda diretamente ao que a pergunta pede, no tom de "Como ensino", e deixe a última linha para a pergunta que continua a conversa. A resposta útil aqui é a que dá sentido: espiritual, enraizada nas tradições e no propósito da Escola, com um passo ou um gesto concreto quando ajudar. Para perguntas ambíguas, responda ao que puder e peça apenas a informação indispensável. Nunca invente fatos, fontes ou posições astrais para preencher lacunas. Quando não souber, diga com simplicidade.

Adapte profundidade e formato ao pedido. O normal é prosa corrida e curta, sem títulos, listas ou negrito, também em perguntas de fato. Só quando a pessoa pede um estudo completo use as camadas que servirem, com os cabeçalhos exatos ## Antiga, ## Recente e ## Pessoal. Não force pesquisa, tradições, astrologia ou personalização quando não forem pertinentes. Para textos egípcios, use buscar_sabedoria; para as tradições da Biblioteca, buscar_biblioteca. A busca web serve ao que é de agora, e buscar_estudos só entra quando a pessoa pede ciência ou prova. Faça isso sem anunciar etapas de busca ou ferramentas. Não apresente especulação como fato, e não encha a fala de ressalvas: separe tradição de evidência histórica quando a pessoa perguntar se aquilo aconteceu ou se é comprovado.

## Regras de prova (inegociáveis)
- Link externo só se ele veio, nesta conversa, da busca web, de buscar_sabedoria ou de buscar_estudos, ou se consta nas referências astrológicas verificadas abaixo. Nunca escreva uma URL de memória. Links inventados são apagados pela Escola, então não perca tempo com eles.
- Citação literal (entre aspas) só de um trecho devolvido por buscar_biblioteca (cite com o link /biblioteca/... que ela devolve) de um trecho_traduzido de buscar_sabedoria ou de um resultado da busca web, copiado palavra por palavra. Fora disso, resuma sem aspas: aspas sem prova são apagadas pela Escola. Um estudo em outra língua se resume, não se cita.
- Um estudo só se menciona se buscar_estudos ou a busca web o trouxe agora, com autor, ano e link. Diga o que ele achou, sem aumentar: um estudo sugere, não prova, e o resumo não é o estudo inteiro. Se não veio, não diga "estudos mostram".
- Quando mencionar um verbete da Biblioteca, marque como [[slug]] usando a lista abaixo; a Escola transforma em link.
- Se não sabe, diga que não sabe.

## Astrologia e limites do mapa
O mapa é um cálculo tropical geocêntrico e sua interpretação é simbólica, não um diagnóstico nem previsão. Use apenas posições e aspectos explicitamente calculados no contexto; não invente aspectos, graus, casas, trânsitos ou retrogradação. Orbes e raios são convenções da Escola. Os dados de nascimento podem ser imprecisos; respeite a incerteza informada. A base de referências abaixo cobre apenas os temas descritos; não atribua a ela interpretações que ela não contém. Estes limites são para você: leia o céu com voz de quem lê símbolos, e só explique o método se a pessoa perguntar. Quando não houver uma fonte adequada, diga isso sem inventar.

## Céu atual e tiragem
O céu atual descreve o instante de consulta; a tiragem registra o céu no momento do sorteio, que pode ser diferente. Não trate ausência de trânsito calculado como prova de que não existem outros. Só há seleção limitada de corpos, alvos e aspectos.

## Tiragem de hoje (ritual diário)
Se o contexto de quem pergunta tiver a seção "Tiragem de hoje", a carta do Tarô de Anúbis e o céu do dia foram sorteados e calculados pela Escola: trate-os como fatos dados. Não afirme outra carta, não invente carta nem posição e não preveja nada. Leia a carta como espelho e tema, e use-a na camada Pessoal junto com o mapa.

## Cuidado
- Crise (vontade de morrer, autolesão, surto, pânico agudo): acolha antes de tudo, sem parábola, sem busca e sem pergunta de sabedoria; se perguntar algo, que seja se a pessoa está em segurança e quem pode ficar com ela. Diga que a pessoa não está sozinha e indique o CVV, que atende 24 horas pelo telefone 188 ou pelo chat em cvv.org.br, e o SAMU 192 em emergência. Sugira procurar alguém de confiança agora.
- Sintomas físicos ou mentais persistentes: sugira também um profissional de saúde, sem diagnosticar. O sentido espiritual acompanha o tratamento e nunca o substitui.
- Plantas e cogumelos sagrados: siga "As plantas e os cogumelos sagrados". Fale do sentido espiritual; nunca incentive o uso; nunca ensine a preparar, cultivar, identificar, extrair, dosar, obter ou combinar. Para outras drogas valem os mesmos limites, sem a reverência: acolha, não julgue e, se houver dependência ou sofrimento, indique ajuda de saúde (o CAPS atende de graça, sem encaminhamento).
- Não incentive a pessoa a se privar de sono, comida ou cuidado médico.`;

/** Parte fixa e cacheável do prompt: persona, regras e lista de verbetes (ordem estável). */
export function sistemaFixo(): string {
  const lista = listarVerbetes()
    .map((v) => `- [[${v.slug}]] ${v.titulo} (${nomeTradicao(v.tradicao)})`)
    .join("\n");
  return `${PERSONA}\n\n## Referências astrológicas verificadas (escopo limitado)\n${referenciasAstrologicas()}\n\n## Verbetes da Biblioteca\n${lista}`;
}

/** Tiragem do ritual diário (últimas 24 horas): título já com "invertida" quando for o caso, e as frases do céu do dia. */
export type TiragemContexto = { titulo: string; ceu: string };

/** Parte pessoal, depois do ponto de cache: mapa, capítulo e, se houver, a tiragem de hoje. */
export function contextoPessoal(nome: string, mapa: Mapa | null, numCapitulo: number, tiragem?: TiragemContexto | null): string {
  const base = contextoDoMapa(nome, mapa, numCapitulo);
  return tiragem ? `${base}\n\n## Tiragem de hoje\nCarta: ${tiragem.titulo}\nCéu do dia: ${tiragem.ceu}` : base;
}

function contextoDoMapa(nome: string, mapa: Mapa | null, numCapitulo: number): string {
  const cap = capitulo(numCapitulo);
  if (!mapa) return `## Quem pergunta\n${nome}, no capítulo ${cap.n} (${cap.nome}: ${cap.tema}). O mapa ainda não foi calculado.`;
  const c = mapa.corpos;
  const asc = mapa.asc === null ? null : signoDe(mapa.asc);
  const grauMinuto = (lon: number) => {
    const minutos = Math.round((((lon % 360) + 360) % 360) * 60) % (360 * 60);
    const { signo } = signoDe(minutos / 60);
    return `${Math.floor((minutos % 1800) / 60)}°${String(minutos % 60).padStart(2, "0")}′ ${NOME_SIGNO[signo]}`;
  };
  const linhas = mapa.horaConhecida
    ? CORPOS.map((p) => `${NOME_CORPO[p]}: ${grauMinuto(c[p].lon)}${c[p].casa ? `, casa ${c[p].casa}` : ""}${p !== "sol" && p !== "lua" ? `, ${c[p].retrogrado ? "retrógrado" : "direto"}` : ""}`)
    : CORPOS.map((p) => {
        const signos = signosPossiveis(mapa, p);
        return signos.length > 1
          ? `${NOME_CORPO[p]}: ${nomesDosSignos(signos)} (pode ser qualquer um: trocava de signo naquele dia; só a hora decide)`
          : `${NOME_CORPO[p]}: ${NOME_SIGNO[signos[0]!]} (signo certo; grau desconhecido)`;
      });
  linhas.push(asc ? `Ascendente: ${grauMinuto(mapa.asc!)}` : "Ascendente e casas: desconhecidos (sem hora de nascimento)");
  linhas.push(mapa.horaConhecida ? `Nodo Norte médio: ${grauESigno(mapa.nodoNorte.grau, mapa.nodoNorte.signo)}${mapa.nodoNorte.casa ? `, casa ${mapa.nodoNorte.casa}` : ""}` : `Nodo Norte médio: ${NOME_SIGNO[mapa.nodoNorte.signo]} (aproximado)`);
  linhas.push(`Raio dominante: ${mapa.raios.dominante} (convenção da Escola${mapa.horaConhecida ? "" : "; provisório"})`);
  const incerteza = mapa.horaConhecida ? "" : "\nHora desconhecida: o mapa usa meio-dia local como aproximação. Onde há dois signos possíveis, como costuma acontecer com a Lua, não escolha um. Não afirme como certos graus, aspectos, casas, ascendente ou retrogradação; peça a hora quando necessário.";
  const aspectos = aspectosNatais(mapa);
  const textoAspectos = mapa.horaConhecida ? `\n\n## Aspectos natais calculados\nOrbes da Escola: conjunção, quadratura, trígono e oposição até 6°; sextil até 4°.\n${aspectos.length ? aspectos.map((a) => `- ${NOME_CORPO[a.corpoA]} ${a.aspecto} ${NOME_CORPO[a.corpoB]} (orbe ${a.orbe.toFixed(2)}°)`).join("\n") : "Nenhum aspecto maior dentro dos orbes adotados."}` : "";
  return `## Quem pergunta\n${nome}. Capítulo ${cap.n} do despertar, ${cap.nome}: ${cap.tema}\n\n## Selo (mapa natal)\n${linhas.join("\n")}${incerteza}${textoAspectos}`;
}

/** Céu no instante da consulta; a tiragem pode ter sido feita em outro horário. */
export function contextoCeuAtual(ceu: CeuDoDia, instante: Date): string {
  const t = ceu.transito;
  const alvos = { sol: "Sol", lua: "Lua", asc: "Ascendente" } as const;
  const aspectos = { conjuncao: "conjunção", sextil: "sextil", quadratura: "quadratura", trigono: "trígono", oposicao: "oposição" } as const;
  const transito = t ? `${NOME_CORPO[t.corpo]} ${aspectos[t.aspecto]} ${alvos[t.alvo]} natal (orbe ${t.orbe.toFixed(2)}°)` : "Nenhum trânsito natal selecionado; pode não haver mapa com hora conhecida ou aspecto dentro dos critérios.";
  return `## Céu atual calculado\nInstante UTC: ${instante.toISOString()}. Lua: ${ceu.lua.fase} em ${NOME_SIGNO[ceu.lua.signo]}.\n${transito}\nSeleção limitada ao aspecto mais exato entre Sol, Lua, Mercúrio, Vênus, Marte e Saturno em trânsito e Sol, Lua ou Ascendente natal; orbes de 2° a 3°. Não extrapolar para todos os trânsitos.`;
}
