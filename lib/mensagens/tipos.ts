export type Conversa = {
  /** null: ainda não existe; nasce com a primeira mensagem. */
  id: string | null;
  outro: { id: string; nome_exibicao: string; avatar_url: string | null };
  estado: "pendente" | "aceita" | "recusada";
  /** Fui eu quem escreveu primeiro. */
  comecei: boolean;
  bloqueada: boolean;
  ultimaEm: string | null;
  ultimoTexto: string | null;
  ultimaMinha: boolean;
  naoLidas: number;
  /** Até quando a outra pessoa já viu. */
  vista: string | null;
};
export type Mensagem = { id: string; conversa_id: string; autor: string; texto: string; criada_em: string };
export const MAX_MENSAGEM = 4000;
/** Quantas mensagens chegam de cada vez. */
export const LEVA_MENSAGENS = 40;

const ERROS: Record<string, string> = {
  indisponivel: "Não dá para escrever para esta pessoa.",
  tamanho: `A mensagem precisa ter entre 1 e ${MAX_MENSAGEM} letras.`,
  devagar: "Muitas mensagens em pouco tempo. Espere um minuto.",
  muitas_conversas: "Você já abriu muitas conversas novas hoje. Amanhã dá para abrir mais.",
  aguardando: "Seu primeiro recado já foi. Dá para continuar quando a pessoa aceitar a conversa.",
};
export const erroDeEnvio = (codigo: string | undefined) => ERROS[codigo ?? ""] ?? "A mensagem não foi. Tente de novo.";

/** Junta o que veio do servidor com o que chegou ao vivo, sem repetir, em ordem. */
export function juntar(...listas: Mensagem[][]): Mensagem[] {
  const porId = new Map(listas.flat().map((m) => [m.id, m]));
  return [...porId.values()].sort((a, b) => Date.parse(a.criada_em) - Date.parse(b.criada_em));
}

const diaDe = (iso: string, fuso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(new Date(iso));
/** Separa por dia: "Hoje", "Ontem" ou a data. */
export function porDia(mensagens: Mensagem[], agora: Date, fuso: string): { dia: string; rotulo: string; mensagens: Mensagem[] }[] {
  const hoje = diaDe(agora.toISOString(), fuso);
  const ontem = diaDe(new Date(agora.getTime() - 86_400_000).toISOString(), fuso);
  const grupos: { dia: string; rotulo: string; mensagens: Mensagem[] }[] = [];
  for (const m of mensagens) {
    const dia = diaDe(m.criada_em, fuso);
    const ultimo = grupos.at(-1);
    if (ultimo?.dia === dia) ultimo.mensagens.push(m);
    else grupos.push({ dia, rotulo: dia === hoje ? "Hoje" : dia === ontem ? "Ontem" : new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, day: "numeric", month: "long" }).format(new Date(m.criada_em)), mensagens: [m] });
  }
  return grupos;
}

/** Quebra o texto em pedaços, separando os endereços http(s) para virarem links. */
export function comLinks(texto: string): { texto: string; href?: string }[] {
  return texto.split(/(https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]])/g).filter(Boolean).map((t) => (/^https?:\/\//.test(t) ? { texto: t, href: t } : { texto: t }));
}
