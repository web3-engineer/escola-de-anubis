/** Preparo do texto para a voz. Sem dependências de servidor: o leitor também usa (voz simples do navegador). */

/** O que a voz deve ler de uma tradução: sem hieróglifos, sem marcas de nota, sem nota do tradutor, sem markdown. */
export function textoParaFala(traducao: string): string {
  return traducao
    .replace(/\[N\. do T\.[^\]]*\]/g, " ")
    .replace(/\[hieróglifo\]/gi, " ")
    .replace(/\[\d+\]|\[\*\]/g, "")
    .replace(/[*_`#>]+/g, "")
    .replace(/\s+([.,;:!?])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

/** Corta um texto em pedaços de até `max` caracteres, em fim de frase; uma frase maior que `max` é cortada no último espaço. */
export function dividirParaTts(texto: string, max = 3800): string[] {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!limpo) return [];
  const frases = limpo.match(/[^.!?]+[.!?]+["”’)»]*|[^.!?]+$/g)?.map((f) => f.trim()).filter(Boolean) ?? [limpo];
  const pedacos: string[] = [];
  let atual = "";
  const fechar = () => {
    if (atual) pedacos.push(atual);
    atual = "";
  };
  for (let f of frases) {
    while (f.length > max) {
      fechar();
      const corte = f.lastIndexOf(" ", max);
      const i = corte > 0 ? corte : max;
      pedacos.push(f.slice(0, i).trim());
      f = f.slice(i).trim();
    }
    if (!atual) atual = f;
    else if (atual.length + 1 + f.length <= max) atual += ` ${f}`;
    else {
      fechar();
      atual = f;
    }
  }
  fechar();
  return pedacos;
}
