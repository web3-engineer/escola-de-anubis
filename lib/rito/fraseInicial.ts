const JANELA_MS = 24 * 60 * 60 * 1000;

/**
 * Quem pode gerar a primeira frase sem confirmar a senha: quem ainda está no rito, ou acabou de completá-lo numa conta com
 * menos de 24 h (a frase vem depois da revelação do Selo). Mais tarde, só em Minha conta e com a senha: uma sessão roubada
 * não cunha frase nova. A idade vem do Auth, não do navegador.
 */
export function podeGerarPrimeiraFrase(perfil: { codinome: string | null; rito_etapa: string }, contaCriadaEm: string | undefined, agora = new Date()): boolean {
  if (!perfil.codinome) return false;
  if (perfil.rito_etapa !== "completo") return true;
  const criada = Date.parse(contaCriadaEm ?? "");
  return Number.isFinite(criada) && agora.getTime() - criada < JANELA_MS;
}
