export const MAX_ARQUIVO = 10 * 1024 * 1024;
export type TipoPublicacao = "recado" | "anotacao" | "arquivo";

export function nomeSeguro(nome: string): string {
  return nome.toWellFormed().replace(/[\u0000-\u001f\u007f/\\]/g, " ").trim().slice(0, 180).toWellFormed() || "arquivo";
}
export function validarPublicacao(tipo: string, texto: string, tamanho: number): string | null {
  if (!["recado", "anotacao", "arquivo"].includes(tipo)) return "Escolha o tipo de publicação.";
  if (texto.length > 8000) return "A publicação pode ter até 8.000 caracteres.";
  if (tipo === "arquivo" && (tamanho <= 0 || tamanho > MAX_ARQUIVO)) return "Escolha um arquivo de até 10 MB.";
  if (tipo !== "arquivo" && !texto) return "Escreva sua mensagem antes de publicar.";
  return null;
}
