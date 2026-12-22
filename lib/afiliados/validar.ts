import { cpfValido, limparCpf } from "./cpf";
import { ehTipoPix, normalizarChavePix, type TipoPix } from "./pix";

export type EstadoForm = { erro?: string; ok?: string; campos?: Record<string, string> };

export type DadosFiscais = { nome: string; cpf: string; pixTipo: TipoPix; pixChave: string };

const texto = (form: FormData, k: string) => String(form.get(k) ?? "");

/** O que a pessoa digitou, para voltar ao formulário quando algo dá errado. */
export function camposDe(form: FormData): Record<string, string> {
  return Object.fromEntries(["nome", "cpf", "pix_tipo", "pix_chave", "termos", "dados"].map((k) => [k, texto(form, k).slice(0, 200)]));
}

export function validarDadosFiscais(form: FormData): { ok: true; dados: DadosFiscais } | { ok: false; erro: string } {
  const nome = texto(form, "nome").replace(/\s+/g, " ").trim();
  if (nome.length < 5 || nome.length > 120 || nome.split(" ").length < 2) {
    return { ok: false, erro: "Escreva o nome completo, como no documento." };
  }
  const cpf = limparCpf(texto(form, "cpf"));
  if (!cpfValido(cpf)) return { ok: false, erro: "Confira o CPF: os números não batem." };
  const tipo = texto(form, "pix_tipo");
  const chave = ehTipoPix(tipo) ? normalizarChavePix(tipo, texto(form, "pix_chave")) : null;
  if (!ehTipoPix(tipo) || !chave) return { ok: false, erro: "Confira a chave Pix para o tipo escolhido." };
  return { ok: true, dados: { nome, cpf, pixTipo: tipo, pixChave: chave } };
}
