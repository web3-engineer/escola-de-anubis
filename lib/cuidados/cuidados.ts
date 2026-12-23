export type Cuidado = { id: string; nome: string; texto: string; medita?: true };

/** Quantos cuidados do dia já completam o passo: a pessoa escolhe quais, sem ordem. */
export const BASTAM = 3;

/** A marca da leitura do dia, para quem não tem estudo pedido pela Escola. Não é um cuidado: não conta entre eles. */
export const ESTUDO = "estudo";

const LIMAO: Cuidado = { id: "limao", nome: "Água com limão ao acordar", texto: "Um copo, se lhe cai bem." };
const AGUA: Cuidado = { id: "agua", nome: "Beber água durante o dia", texto: "Deixe uma garrafa à vista." };
const MEDITAR: Cuidado = { id: "meditar", nome: "Meditar em silêncio", texto: "Escolha o tempo. Um sino avisa o fim.", medita: true };
const GRATIDAO: Cuidado = { id: "gratidao", nome: "Agradecer antes de dormir", texto: "Três coisas do dia, em voz baixa." };

/** Um cuidado para cada dia da semana (domingo = 0), na força do planeta que rege o dia. */
const DO_PLANETA: readonly Cuidado[] = [
  { id: "sol", nome: "Tomar o sol da manhã", texto: "Dia do Sol: alguns minutos ao ar livre." },
  { id: "sonho", nome: "Anotar o sonho da noite", texto: "Dia da Lua: uma linha no caderno já basta." },
  { id: "corpo", nome: "Caminhar ou mover o corpo", texto: "Dia de Marte: no ritmo que o seu corpo aceita." },
  { id: "leitura", nome: "Ler dez páginas", texto: "Dia de Mercúrio: com o celular longe." },
  { id: "ajuda", nome: "Ajudar alguém sem contar", texto: "Dia de Júpiter: um gesto que só você sabe." },
  { id: "mesa", nome: "Fazer uma refeição sem telas", texto: "Dia de Vênus: sinta o cheiro e o sabor." },
  { id: "canto", nome: "Arrumar um canto da casa", texto: "Dia de Saturno: um só, até o fim." },
];

/** Os cuidados de um dia local ("AAAA-MM-DD"). */
export function cuidadosDoDia(dia: string): Cuidado[] {
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay();
  return [LIMAO, AGUA, MEDITAR, DO_PLANETA[semana]!, GRATIDAO];
}

/** Um dia que pode ser "hoje" em algum fuso do mundo. */
export function podeSerHoje(dia: string, agora: Date): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return false;
  const hoje = Date.parse(`${agora.toISOString().slice(0, 10)}T00:00:00Z`);
  return Math.abs(Date.parse(`${dia}T00:00:00Z`) - hoje) <= 86_400_000;
}
