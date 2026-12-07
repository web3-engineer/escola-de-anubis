import * as A from "astronomy-engine";
import type { FaseLua } from "@/lib/astro/luaDoDia";

/** Os sete planetas clássicos, regentes dos dias da semana. */
export type Planeta = "sol" | "lua" | "marte" | "mercurio" | "jupiter" | "venus" | "saturno";

export type Regente = { planeta: Planeta; nome: string; simbolo: string; arcanjo: string; palavras: string };

const FUSO = "America/Sao_Paulo";

/** Regentes dos dias segundo o Heptameron (domingo = 0), na ordem caldeia dos dias. */
const REGENTES: readonly Regente[] = [
  { planeta: "sol", nome: "Sol", simbolo: "☉", arcanjo: "Miguel", palavras: "vitalidade, propósito, liderança" },
  { planeta: "lua", nome: "Lua", simbolo: "☽", arcanjo: "Gabriel", palavras: "intuição, sonhos, emoções" },
  { planeta: "marte", nome: "Marte", simbolo: "♂", arcanjo: "Samael", palavras: "coragem, ação, disciplina" },
  { planeta: "mercurio", nome: "Mercúrio", simbolo: "☿", arcanjo: "Rafael", palavras: "mente, comunicação, estudos" },
  { planeta: "jupiter", nome: "Júpiter", simbolo: "♃", arcanjo: "Tzadkiel", palavras: "expansão, sabedoria, generosidade" },
  { planeta: "venus", nome: "Vênus", simbolo: "♀", arcanjo: "Anael", palavras: "amor, beleza, harmonia" },
  { planeta: "saturno", nome: "Saturno", simbolo: "♄", arcanjo: "Cassiel", palavras: "estrutura, limites, tempo" },
];

const SEMANA_CURTA: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

const partesSP = new Intl.DateTimeFormat("en-US", {
  timeZone: FUSO,
  year: "numeric",
  month: "numeric",
  day: "numeric",
  weekday: "short",
});

/** Ano, mês (1–12), dia e dia da semana (0 = domingo) no fuso de São Paulo. */
export function dataEmSaoPaulo(agora: Date): { ano: number; mes: number; dia: number; semana: number } {
  const p = Object.fromEntries(partesSP.formatToParts(agora).map((x) => [x.type, x.value]));
  return { ano: Number(p.year), mes: Number(p.month), dia: Number(p.day), semana: SEMANA_CURTA[p.weekday!] ?? 0 };
}

export function regenteDoDia(agora: Date): Regente {
  return REGENTES[dataEmSaoPaulo(agora).semana]!;
}

const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

/** "6 de dezembro", no dia de São Paulo. */
export function dataPorExtenso(agora: Date): string {
  const { dia, mes } = dataEmSaoPaulo(agora);
  return `${dia} de ${MESES[mes - 1]}`;
}

const fmtMomento = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const fmtSemana = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, weekday: "long" });

/** "sábado, 5 de dezembro às 23:30", na hora de São Paulo. */
export const momentoPorExtenso = (d: Date) => fmtMomento.format(d);

/** "segunda-feira", no dia de São Paulo. */
export const diaDaSemana = (d: Date) => fmtSemana.format(d);

export const PALAVRAS_FASE: Record<FaseLua, string> = {
  nova: "início, intenção, recolhimento",
  crescente: "expansão, projetos, movimento",
  cheia: "culminância, revelação, gratidão",
  minguante: "liberação, limpeza, encerramento",
};

export const TEXTO_FASE: Record<FaseLua, { pede: string; praticas: string[] }> = {
  nova: {
    pede:
      "O ciclo recomeça: a Lua nasce do escuro e, noite após noite, deixa ver um fio de luz. É tempo de silêncio e de semente: antes de agir, escute o que quer nascer em você e dê a isso um nome.",
    praticas: [
      "Escreva no Caderno uma intenção curta para este ciclo.",
      "Faça uma meditação em silêncio, sem buscar resposta.",
      "Arrume um canto da casa ou do altar para o que vai começar.",
    ],
  },
  crescente: {
    pede:
      "A luz cresce noite após noite. A fase pede movimento: dar o primeiro passo no que foi semeado na Lua nova e sustentar o esforço quando o entusiasmo esfria.",
    praticas: [
      "Escolha uma ação concreta para a sua intenção e faça hoje.",
      "Estude um capítulo da Biblioteca ligado ao que você está construindo.",
      "Acenda uma vela ao começar um trabalho e apague ao terminar.",
    ],
  },
  cheia: {
    pede:
      "A Lua chega ao rosto inteiro e começa, devagar, a devolver a luz. O que estava oculto aparece: é hora de reconhecer o caminho feito, agradecer e olhar com honestidade para o que se revelou.",
    praticas: [
      "Faça uma leitura no Oráculo sobre o que este ciclo revelou.",
      "Escreva três coisas pelas quais você é grato neste ciclo.",
      "Contemple a Lua por alguns minutos, em silêncio.",
    ],
  },
  minguante: {
    pede:
      "A luz recolhe e o ciclo caminha para o fim. A fase pede soltar: encerrar o que já cumpriu o seu papel, limpar o espaço e descansar antes do recomeço.",
    praticas: [
      "Liste o que você quer deixar para trás e risque cada item.",
      "Faça uma limpeza da casa ou do altar, com atenção.",
      "Durma mais cedo e reduza os compromissos dispensáveis.",
    ],
  },
};

/** Os quartos da Lua (0 = nova, 1 = crescente, 2 = cheia, 3 = minguante) na mesma classificação de luaDoDia. */
const FASE_DO_QUARTO: readonly FaseLua[] = ["nova", "crescente", "cheia", "minguante"];

/**
 * A fase como nos calendários brasileiros: leva o nome do último quarto que já passou (a Lua nova vai do instante
 * da Lua nova até o quarto crescente, e assim por diante). Assim a fase de agora nunca contradiz `proximasFases`.
 * (O ritual usa `luaDoDia`, com janelas centradas em cada quarto; as páginas do Templo usam esta.)
 */
export function faseDoCiclo(d: Date): FaseLua {
  return FASE_DO_QUARTO[Math.floor(A.MoonPhase(d) / 90) % 4]!;
}

/** Próximos instantes exatos de Lua nova, quarto crescente, cheia e quarto minguante, de `desde` até `dias` depois. */
export function proximasFases(desde: Date, dias: number): { fase: FaseLua; quando: Date }[] {
  const fim = desde.getTime() + dias * 86_400_000;
  const lista: { fase: FaseLua; quando: Date }[] = [];
  let q = A.SearchMoonQuarter(desde);
  while (q.time.date.getTime() < fim) {
    lista.push({ fase: FASE_DO_QUARTO[q.quarter]!, quando: q.time.date });
    q = A.NextMoonQuarter(q);
  }
  return lista;
}

/** Os sete dias a partir de hoje (dia de São Paulo), cada um ao meio-dia de São Paulo (15h UTC). */
export function semana(agora: Date): { data: Date; regente: Regente; fase: FaseLua }[] {
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  return Array.from({ length: 7 }, (_, i) => {
    const data = new Date(Date.UTC(ano, mes - 1, dia + i, 15));
    return { data, regente: regenteDoDia(data), fase: faseDoCiclo(data) };
  });
}
