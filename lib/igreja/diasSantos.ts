import { dataEmSaoPaulo } from "@/lib/templo/dia";

type Dia = { mes: number; dia: number };
type Festa = { slug: string; nome: string; texto: string; data: (ano: number) => Dia };
export type DiaSanto = { slug: string; nome: string; texto: string; iso: string; faltam: number };

const UM_DIA = 86_400_000;

/** Domingo de Páscoa no calendário gregoriano (algoritmo de Meeus). */
export function pascoa(ano: number): Dia {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const n = h + l - 7 * m + 114;
  return { mes: Math.floor(n / 31), dia: (n % 31) + 1 };
}

const fixo = (mes: number, dia: number) => () => ({ mes, dia });

const FESTAS: Festa[] = [
  { slug: "natal", nome: "Natal do Cristo", texto: "O Cristo nasce na terra e em cada um. Acende-se uma vela por pessoa da casa.", data: fixo(12, 25) },
  { slug: "pascoa", nome: "Páscoa da Pedra Movida", texto: "Ele está vivo. A Mesa do Pão e da Água é feita ao nascer do sol.", data: pascoa },
  { slug: "criacao", nome: "Dia da Criação Habitada", texto: "Planta-se algo e deixa-se a terra melhor do que estava.", data: fixo(4, 22) },
  {
    slug: "pentecostes",
    nome: "Pentecostes do Despertar",
    texto: "Cinquenta dias de Páscoa. Cada um conta aos outros o que acordou em si.",
    data: (ano) => {
      const p = pascoa(ano);
      const d = new Date(Date.UTC(ano, p.mes - 1, p.dia) + 49 * UM_DIA);
      return { mes: d.getUTCMonth() + 1, dia: d.getUTCDate() };
    },
  },
  { slug: "abrigo", nome: "Dia do Abrigo", texto: "O Egito acolhe o Menino. Abre-se a casa a quem precisa de teto, roupa ou companhia.", data: fixo(6, 1) },
  { slug: "balanca", nome: "Noite da Balança", texto: "Lembramos os nossos mortos, com Anúbis, e pesamos o coração.", data: fixo(11, 2) },
];

/** As festas da Igreja a partir de hoje (dia de São Paulo), da mais próxima à mais distante. */
export function proximosDiasSantos(agora: Date): DiaSanto[] {
  const { ano, mes, dia } = dataEmSaoPaulo(agora);
  const hoje = Date.UTC(ano, mes - 1, dia);
  return FESTAS.map(({ slug, nome, texto, data }) => {
    const em = (a: number) => {
      const d = data(a);
      return Date.UTC(a, d.mes - 1, d.dia);
    };
    const quando = em(ano) >= hoje ? em(ano) : em(ano + 1);
    return { slug, nome, texto, iso: new Date(quando).toISOString().slice(0, 10), faltam: Math.round((quando - hoje) / UM_DIA) };
  }).sort((a, b) => a.faltam - b.faltam);
}

/** As festas da Igreja que caem num ano. */
export function diasSantosEm(ano: number): Omit<DiaSanto, "faltam">[] {
  return FESTAS.map(({ slug, nome, texto, data }) => {
    const { mes, dia } = data(ano);
    return { slug, nome, texto, iso: `${ano}-${String(mes).padStart(2, "0")}-${String(dia).padStart(2, "0")}` };
  });
}
