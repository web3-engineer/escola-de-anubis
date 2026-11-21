/** O que é pessoal e fica no aparelho: rascunhos do caderno e o rastro de leitura. O tamanho da letra fica. */
const PESSOAIS = ["anubis:caderno:", "anubis:progresso:", "anubis:ultimo-verbete"];

/** Ao sair (ou apagar a conta), não deixa nada pessoal para quem usar o aparelho depois. */
export function limparDadosDoAparelho() {
  try {
    const chaves = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter((k): k is string => !!k && PESSOAIS.some((p) => k.startsWith(p)));
    for (const k of chaves) localStorage.removeItem(k);
  } catch {
    /* sem armazenamento: nada a limpar */
  }
}
