const JANELA_MS = 24 * 60 * 60 * 1000;

/**
 * Quem pode gerar a primeira frase sem confirmar a senha: quem ainda está no rito, ou completou-o há menos de 24 h
 * (a frase vem depois da revelação do Selo). Mais tarde, só em Minha conta e com a senha: uma sessão roubada não cunha frase
 * nova. `marcos` são as datas que o servidor conhece: a da conta e a do aviso deixado ao completar o rito (quem criou a
 * conta num dia e terminou em outro também recebe a sua frase).
 */
export function podeGerarPrimeiraFrase(perfil: { codinome: string | null; rito_etapa: string }, marcos: (string | null | undefined)[], agora = new Date()): boolean {
  if (!perfil.codinome) return false;
  if (perfil.rito_etapa !== "completo") return true;
  return marcos.some((m) => agora.getTime() - Date.parse(m ?? "") < JANELA_MS); // data inválida dá NaN: não vale
}
