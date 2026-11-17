/**
 * As 7 perguntas do Rito. Cada opção soma pontos aos capítulos listados.
 * Rascunho editável pelo dono: mude textos e capítulos à vontade (mantenha 4 opções por pergunta).
 */
export type Pergunta = { texto: string; opcoes: { texto: string; capitulos: number[] }[] };

export const PERGUNTAS: Pergunta[] = [
  {
    texto: "Quando você acorda de madrugada, o que costuma estar acontecendo?",
    opcoes: [
      { texto: "Acordo do nada, quase sempre perto das três", capitulos: [1] },
      { texto: "Acordo de um sonho pesado, com medo ou raiva", capitulos: [2] },
      { texto: "Acordo com a sensação de que algo terminou", capitulos: [3, 4] },
      { texto: "Acordo com uma ideia que preciso anotar", capitulos: [5, 6] },
    ],
  },
  {
    texto: "O que mais te move agora?",
    opcoes: [
      { texto: "Entender os sinais que começaram a aparecer", capitulos: [1] },
      { texto: "Encarar algo em mim que eu evitava", capitulos: [2] },
      { texto: "Recomeçar depois de uma perda ou de um fim", capitulos: [4] },
      { texto: "Descobrir o que eu vim fazer aqui", capitulos: [5] },
    ],
  },
  {
    texto: "Um símbolo que tem te seguido:",
    opcoes: [
      { texto: "Números repetidos, luzes no céu", capitulos: [1] },
      { texto: "Cobras, espelhos, porões", capitulos: [2] },
      { texto: "Cães, chacais, portais, cemitérios", capitulos: [3] },
      { texto: "Fogo, o sol nascendo, a fênix", capitulos: [4] },
    ],
  },
  {
    texto: "Como você se relaciona com a morte?",
    opcoes: [
      { texto: "Evito pensar nisso", capitulos: [1, 2] },
      { texto: "Perdi alguém e isso me abriu", capitulos: [3] },
      { texto: "Sinto que eu mesmo já morri e voltei", capitulos: [4] },
      { texto: "Vejo como parte da Obra", capitulos: [6] },
    ],
  },
  {
    texto: "O que você faria com uma noite inteira livre?",
    opcoes: [
      { texto: "Olharia o céu esperando um sinal", capitulos: [1] },
      { texto: "Escreveria sobre os meus medos", capitulos: [2] },
      { texto: "Estudaria um texto antigo até entender", capitulos: [6] },
      { texto: "Juntaria gente para conversar sobre isso", capitulos: [7] },
    ],
  },
  {
    texto: "A frase que mais te pega:",
    opcoes: [
      { texto: "Tem alguma coisa me chamando.", capitulos: [1] },
      { texto: "Faze o que tu queres há de ser tudo da Lei.", capitulos: [5] },
      { texto: "Solve et coagula.", capitulos: [6] },
      { texto: "Ninguém desperta sozinho.", capitulos: [7] },
    ],
  },
  {
    texto: "O que você espera da Escola?",
    opcoes: [
      { texto: "Saber que não estou enlouquecendo", capitulos: [1] },
      { texto: "Atravessar uma fase escura", capitulos: [3] },
      { texto: "Encontrar a minha Verdadeira Vontade", capitulos: [5] },
      { texto: "Ajudar quem está chegando agora", capitulos: [7] },
    ],
  },
];
