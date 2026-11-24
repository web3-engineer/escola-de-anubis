/** Uma falha de rede nunca deve ser confundida com uma nova versão. */
export async function existeAtualizacao(versaoAtual: string, buscar: typeof fetch = fetch): Promise<boolean> {
  try {
    const resposta = await buscar("/api/versao", { cache: "no-store" });
    if (!resposta.ok) return false;
    const dados: unknown = await resposta.json();
    return typeof dados === "object" && dados !== null && "versao" in dados && typeof dados.versao === "string" && dados.versao.length > 0 && dados.versao !== versaoAtual;
  } catch {
    return false;
  }
}
