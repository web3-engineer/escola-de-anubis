import { z } from "zod";

/** Uma pergunta do rito. Cada resposta soma pontos aos capítulos listados. O dono edita em /admin/perguntas. */
export type Pergunta = { texto: string; opcoes: { texto: string; capitulos: number[] }[] };

export const MAX_PERGUNTAS = 7;
export const MIN_OPCOES = 2;
export const MAX_OPCOES = 4;
export const MAX_CAPITULOS_POR_OPCAO = 2;

const CAPITULO_INVALIDO = "Escolha um dos sete capítulos para cada resposta.";
const esquemaOpcao = z.object({
  texto: z.string().trim().min(1, "Há uma resposta sem texto.").max(120, "Cada resposta pode ter no máximo 120 caracteres."),
  capitulos: z
    .array(z.number(CAPITULO_INVALIDO).int(CAPITULO_INVALIDO).min(1, CAPITULO_INVALIDO).max(7, CAPITULO_INVALIDO))
    .min(1, "Escolha ao menos um capítulo para cada resposta.")
    .max(MAX_CAPITULOS_POR_OPCAO, `Cada resposta pode apontar para até ${MAX_CAPITULOS_POR_OPCAO} capítulos.`)
    .refine((c) => new Set(c).size === c.length, "Uma resposta repete o mesmo capítulo."),
});

export const esquemaPerguntas = z
  .array(
    z.object({
      texto: z.string().trim().min(1, "Há uma pergunta sem texto.").max(160, "Cada pergunta pode ter no máximo 160 caracteres."),
      opcoes: z
        .array(esquemaOpcao)
        .min(MIN_OPCOES, `Cada pergunta precisa de pelo menos ${MIN_OPCOES} respostas.`)
        .max(MAX_OPCOES, `Cada pergunta pode ter até ${MAX_OPCOES} respostas.`)
        .refine((o) => new Set(o.map((x) => x.texto.toLowerCase())).size === o.length, "Uma pergunta tem duas respostas iguais."),
    }),
  )
  .min(1, "O rito precisa de pelo menos uma pergunta.")
  .max(MAX_PERGUNTAS, `O rito pode ter até ${MAX_PERGUNTAS} perguntas.`);

/** As três essenciais, de fábrica. Juntas alcançam os sete capítulos. */
export const PERGUNTAS_PADRAO: Pergunta[] = [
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
    texto: "Qual frase mais te pega?",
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
      { texto: "Encontrar a minha Verdadeira Vontade", capitulos: [5, 6] },
      { texto: "Ajudar quem está chegando agora", capitulos: [7] },
    ],
  },
];

/** O que veio do banco (JSON em texto) ou as de fábrica, se não houver nada ou se estiver inválido. */
export function perguntasGuardadas(valor: string | null | undefined): Pergunta[] {
  if (!valor) return PERGUNTAS_PADRAO;
  try {
    const r = esquemaPerguntas.safeParse(JSON.parse(valor));
    return r.success ? r.data : PERGUNTAS_PADRAO;
  } catch {
    return PERGUNTAS_PADRAO;
  }
}

/** Muda quando qualquer pergunta, resposta, peso ou ordem muda: o servidor recusa respostas dadas a outra versão. */
export function assinaturaDasPerguntas(perguntas: Pergunta[]): string {
  let h = 5381;
  for (const ch of JSON.stringify(perguntas.map((p) => [p.texto, p.opcoes.map((o) => [o.texto, o.capitulos])]))) h = ((h * 33) ^ ch.codePointAt(0)!) >>> 0;
  return h.toString(36);
}
