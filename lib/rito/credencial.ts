/**
 * Credencial da Escola: codinome + senha. Sem e-mail de verdade: por baixo, o Supabase Auth guarda um identificador
 * interno no domínio reservado `.invalid`, que nunca entrega mensagem. Vale no servidor e no navegador.
 * O mesmo formato está no banco (profiles.codinome) e em scripts/criar-admin.mjs.
 */
export const FORMATO_CODINOME = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const DOMINIO_INTERNO = "membros.anubis.invalid";

export const normalizarCodinome = (bruto: string) => bruto.trim().toLowerCase();

export const emailInterno = (codinome: string) => `${normalizarCodinome(codinome)}@${DOMINIO_INTERNO}`;

/** Mensagem de erro para a pessoa, ou null se o codinome (já normalizado) serve. */
export function conferirCodinome(codinome: string): string | null {
  if (codinome.length < 3) return "O codinome precisa de pelo menos 3 caracteres.";
  if (codinome.length > 24) return "O codinome pode ter no máximo 24 caracteres.";
  if (!FORMATO_CODINOME.test(codinome)) return "Use só letras sem acento, números, ponto, traço ou sublinhado, começando por letra ou número.";
  return null;
}

export function conferirSenha(senha: string, repetida: string): string | null {
  if (senha.length < 8) return "A senha precisa de pelo menos 8 caracteres.";
  if (senha.length > 72) return "A senha pode ter no máximo 72 caracteres.";
  if (senha !== repetida) return "As duas senhas não conferem.";
  return null;
}

const ALFABETO_SENHA = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

/** Senha que o admin entrega a quem perdeu a sua; a pessoa troca em /conta. */
export function senhaProvisoria(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return [...bytes].map((b) => ALFABETO_SENHA[b % ALFABETO_SENHA.length]).join("");
}
