import type { Mensagem } from "@/lib/mensagens/tipos";

export type EstadoVendedor = "conversa" | "aceito" | "recusado";
export type Cadastro = { user_id: string; tipo: "pessoa" | "empresa"; nome: string; cnpj: string | null; estado: EstadoVendedor; criado_em: string };
export const COLUNAS_VENDEDOR = "user_id, tipo, nome, cnpj, estado, criado_em";

export type MensagemCuradoria = { id: string; da_escola: boolean; /** Só os ADMs veem quem respondeu. */ autor: string | null; texto: string; criada_em: string };
export type Candidato = Cadastro & { nome_exibicao: string; avatar_url: string | null; ultimo_texto: string | null; ultima_em: string | null; esperando: boolean };

/** Para reaproveitar a separação por dia das conversas da tribo. */
export const comoMensagem = (m: MensagemCuradoria): Mensagem & MensagemCuradoria => ({ ...m, conversa_id: "curadoria", autor: m.autor ?? "" });

const ERROS: Record<string, string> = {
  tamanho: "Escreva um pouco mais: ao menos uma frase.",
  devagar: "Muitas mensagens em pouco tempo. Espere um minuto.",
  encerrada: "Esta conversa foi encerrada pela curadoria.",
  propria: "Outro ADM precisa decidir sobre o seu pedido.",
  indisponivel: "Não dá para fazer isto agora.",
};
export const erroDeCuradoria = (codigo: string | undefined) => ERROS[codigo ?? ""] ?? "Não consegui agora. Tente de novo.";

/** O que a curadoria olha. Dito antes, para ninguém ser pego de surpresa. */
export const CRITERIOS = [
  "O produto ou serviço é seu, ou você tem direito de vender.",
  "O anúncio diz a verdade: foto do próprio produto, preço certo e prazo que dá para cumprir.",
  "Nada que prometa curar doença ou trocar o tratamento de alguém.",
  "Nada proibido por lei, e nada feito de animais protegidos.",
];
