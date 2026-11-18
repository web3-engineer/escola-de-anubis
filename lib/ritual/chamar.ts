export const SEM_CONEXAO = "Sem conexão com a Escola. Tente de novo quando a internet voltar.";

/**
 * Chama uma Server Action do cliente sem deixar a falha de rede estourar na tela (as páginas do ritual abrem offline).
 * O redirecionamento do Next (login expirado) não é erro: é deixado passar.
 */
export async function chamarServidor<T>(fn: () => Promise<T>): Promise<{ ok: true; valor: T } | { ok: false; erro: string }> {
  try {
    return { ok: true, valor: await fn() };
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
    return { ok: false, erro: SEM_CONEXAO };
  }
}
