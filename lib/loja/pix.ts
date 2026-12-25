import { normalizarChavePix, TIPOS_PIX, type TipoPix } from "@/lib/afiliados/pix";
import { formatarCpf } from "@/lib/afiliados/cpf";
import { cnpjValido, formatarCnpj, limparCnpj } from "@/lib/vender/cnpj";

/** A Escola também pode receber por CNPJ. */
export type TipoPixEscola = TipoPix | "cnpj";
export const TIPOS_PIX_ESCOLA: { valor: TipoPixEscola; rotulo: string }[] = [{ valor: "cnpj", rotulo: "CNPJ" }, ...TIPOS_PIX];
export const ehTipoPixEscola = (v: unknown): v is TipoPixEscola => TIPOS_PIX_ESCOLA.some((t) => t.valor === v);

export function normalizarPixEscola(tipo: TipoPixEscola, chave: string): string | null {
  if (tipo === "cnpj") return cnpjValido(chave) ? limparCnpj(chave) : null;
  return normalizarChavePix(tipo, chave);
}

/** Como a chave aparece na tela; o que se copia é sempre a chave crua, que qualquer banco reconhece. */
export function mostrarPix(tipo: string, chave: string): string {
  if (tipo === "cnpj") return formatarCnpj(chave);
  if (tipo === "cpf") return formatarCpf(chave);
  const t = /^\+55(\d{2})(\d{4,5})(\d{4})$/.exec(chave);
  return tipo === "telefone" && t ? `(${t[1]}) ${t[2]}-${t[3]}` : chave;
}
