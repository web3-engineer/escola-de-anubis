/**
 * Credencial da Escola: nome + senha. A pessoa escolhe um nome só ("Iara Luz"): é o que a tribo vê e, normalizado, é o
 * `codinome` com que ela entra ("iara.luz"). Sem e-mail de verdade: por baixo, o Supabase Auth guarda um identificador
 * interno no domínio reservado `.invalid`, que nunca entrega mensagem. Vale no servidor e no navegador.
 * O mesmo formato está no banco (profiles.codinome) e em scripts/criar-admin.mjs.
 */
export const FORMATO_CODINOME = /^[a-z0-9][a-z0-9._-]{2,23}$/;
const DOMINIO_INTERNO = "membros.anubis.invalid";

/** Tamanho máximo do nome escolhido no rito (o mesmo do codinome que sai dele). */
export const NOME_MAX = 24;

/**
 * O codinome que sai do que a pessoa escreveu: sem acentos, minúsculo, espaços viram ponto e o resto cai fora. Um
 * codinome já válido não muda, então quem entrou antes continua entrando igual.
 */
export const normalizarCodinome = (bruto: string) =>
  bruto
    .trim()
    .normalize("NFD")
    .toLowerCase()
    .replace(/\s+/g, ".")
    .replace(/[^a-z0-9._-]/g, "")
    .replace(/^[._-]+/, "");

export const emailInterno = (codinome: string) => `${normalizarCodinome(codinome)}@${DOMINIO_INTERNO}`;

/** Mensagem de erro para a pessoa, ou null se o codinome (já normalizado) serve. */
export function conferirCodinome(codinome: string): string | null {
  if (codinome.length < 3) return "O nome precisa de pelo menos 3 letras (de A a Z) ou números.";
  if (codinome.length > NOME_MAX) return `O nome pode ter no máximo ${NOME_MAX} caracteres.`;
  if (!FORMATO_CODINOME.test(codinome)) return "Comece o nome por uma letra ou um número.";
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
