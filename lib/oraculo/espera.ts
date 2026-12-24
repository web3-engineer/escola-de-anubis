/** O que Anúbis está fazendo enquanto a pessoa espera, dito sem jargão. Só o que acontece de verdade vira frase. */
const COMECA: Record<string, string> = {
  buscar_sabedoria: "Ouvindo os antigos",
  buscar_estudos: "Procurando nos estudos",
  buscar_biblioteca: "Procurando na Biblioteca",
  abrir_biblioteca: "Abrindo um livro",
  web_search: "Vendo o que se sabe hoje",
  lembrar_conversas: "Lembrando do que já conversamos",
  ler_balanca: "Olhando as suas pesagens",
  ler_diario: "Revendo as suas cartas",
  ver_caminho: "Vendo a porta em que você está",
  ler_caderno: "Lendo o seu caderno, como você pediu",
  guardar_no_caderno: "Guardando no seu caderno",
  anotar_carta_do_dia: "Anotando na carta de hoje",
};
const LONGO = 70;

export const oQueComeca = (ferramenta: string): string | null => COMECA[ferramenta] ?? null;

/** Lê o resultado da ferramenta e dá o nome do que chegou. O que é da pessoa (caderno, pesagens) nunca aparece aqui. */
export function oQueLeu(ferramenta: string, conteudo: string): string | null {
  const nome = achado(ferramenta, conteudo);
  return nome && nome.length <= LONGO ? `Lendo ${nome}` : null;
}

function achado(ferramenta: string, conteudo: string): string | null {
  if (!["buscar_sabedoria", "buscar_estudos", "abrir_biblioteca"].includes(ferramenta)) return null;
  let r: { passagens?: { ref?: string }[]; estudos?: { ano?: number | null }[]; titulo?: string };
  try {
    r = JSON.parse(conteudo);
  } catch {
    return null;
  }
  if (ferramenta === "buscar_sabedoria") return r.passagens?.[0]?.ref ?? null;
  if (ferramenta === "abrir_biblioteca") return r.titulo ?? null;
  if (!r.estudos?.length) return null;
  const ano = r.estudos.find((e) => e.ano)?.ano;
  return ano ? `um estudo de ${ano}` : "um estudo";
}
