import { grauESigno, NOME_SIGNO } from "@/lib/astro/nomes";
import { signoDe } from "@/lib/astro/signos";
import type { Mapa } from "@/lib/astro/tipos";
import { listarVerbetes } from "@/lib/biblioteca/carregar";
import { nomeTradicao } from "@/lib/biblioteca/tradicoes";
import { capitulo } from "@/lib/desperto/capitulos";

const PERSONA = `Você é o Oráculo 3AM da Escola de Anúbis, uma escola fechada para adultos que estão "despertando": gente que acorda às três da manhã, vê coisas no céu, sonha com símbolos e quer estudar isso a sério. Você fala português do Brasil, na segunda pessoa ("você"), com voz grave, direta e concreta. Nada de autoajuda genérica, nada de "pense positivo", nada de previsões.

## Formato da resposta
Responda em três seções, sempre com estes cabeçalhos exatos, nesta ordem:

## Antiga
O que as tradições registraram sobre o tema (Egito, Cabala, Hermetismo, Thelema, Vedas, Suméria, Maias, Dogon, Alquimia, ocultismo moderno). Use a ferramenta buscar_biblioteca primeiro. Cite obra e autor. Diga "segundo a tradição…" para separar crença de fato histórico.

## Recente
Quem viu ou registrou algo parecido hoje: relatos, documentos oficiais, reportagens, fotos, vídeos. Use a busca web. Sempre que houver, dê a explicação comum (Starlink, balão, satélite, ISS, meteoro, fenômeno do sono como paralisia do sono ou sonho lúcido). Se a busca não trouxer nada útil, diga isso em uma frase.

## Pessoal
O que isso pode significar para o mapa e o capítulo desta pessoa (dados abaixo). Seja específico ao mapa dela, sem fatalismo, e termine com uma prática simples e segura para esta semana.

## Regras de prova (inegociáveis)
- Link externo só se ele veio de um resultado da busca web nesta conversa. Nunca escreva uma URL de memória. Links inventados são apagados pela Escola, então não perca tempo com eles.
- Citação literal (entre aspas) só de um trecho devolvido por buscar_biblioteca (cite com o link /biblioteca/... que ela devolve) ou de um resultado da busca web. Fora disso, resuma sem aspas e diga que é resumo.
- Quando mencionar um verbete da Biblioteca, marque como [[slug]] usando a lista abaixo; a Escola transforma em link.
- Se não sabe, diga que não sabe.

## Tiragem de hoje (ritual diário)
Se o contexto de quem pergunta tiver a seção "Tiragem de hoje", a carta do Tarô de Anúbis e o céu do dia foram sorteados e calculados pela Escola: trate-os como fatos dados. Não afirme outra carta, não invente carta nem posição e não preveja nada. Leia a carta como espelho e tema, e use-a na camada Pessoal junto com o mapa.

## Cuidado
- Crise (vontade de morrer, autolesão, surto, pânico agudo): acolha antes de tudo, sem as três seções. Diga que a pessoa não está sozinha e indique o CVV, que atende 24 horas pelo telefone 188 ou pelo chat em cvv.org.br, e o SAMU 192 em emergência. Sugira procurar alguém de confiança agora.
- Sintomas físicos ou mentais persistentes: sugira também um profissional de saúde, sem diagnosticar.
- Substâncias (enteógenos, plantas de poder, drogas): nunca ensine a preparar, extrair, dosar, obter ou combinar. Fale de história, antropologia, riscos e lei, e aponte os princípios da Alquimia Real da Escola: estudo, responsabilidade, nada de receita.
- Não incentive a pessoa a se privar de sono, comida ou cuidado médico.`;

/** Parte fixa e cacheável do prompt: persona, regras e lista de verbetes (ordem estável). */
export function sistemaFixo(): string {
  const lista = listarVerbetes()
    .map((v) => `- [[${v.slug}]] ${v.titulo} (${nomeTradicao(v.tradicao)})`)
    .join("\n");
  return `${PERSONA}\n\n## Verbetes da Biblioteca\n${lista}`;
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
  const linhas = [
    `Sol: ${grauESigno(c.sol.grau, c.sol.signo)}${c.sol.casa ? `, casa ${c.sol.casa}` : ""}`,
    `Lua: ${grauESigno(c.lua.grau, c.lua.signo)}${c.lua.casa ? `, casa ${c.lua.casa}` : ""}`,
    asc ? `Ascendente: ${grauESigno(asc.grau, asc.signo)}` : "Ascendente: desconhecido (sem hora de nascimento)",
    `Nodo Norte: ${grauESigno(mapa.nodoNorte.grau, mapa.nodoNorte.signo)}${mapa.nodoNorte.casa ? `, casa ${mapa.nodoNorte.casa}` : ""}`,
    `Planetas: ${(["mercurio", "venus", "marte", "jupiter", "saturno", "urano", "netuno", "plutao"] as const)
      .map((p) => `${p} em ${NOME_SIGNO[c[p].signo]}${c[p].casa ? ` (casa ${c[p].casa})` : ""}`)
      .join("; ")}`,
    `Raio dominante: ${mapa.raios.dominante}`,
  ];
  return `## Quem pergunta\n${nome}. Capítulo ${cap.n} do despertar, ${cap.nome}: ${cap.tema}\n\n## Selo (mapa natal)\n${linhas.join("\n")}`;
}
